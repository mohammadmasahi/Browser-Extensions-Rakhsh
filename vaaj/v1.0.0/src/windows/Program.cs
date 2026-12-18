using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Automation;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("Vaaj")]
[assembly: System.Reflection.AssemblyProduct("Vaaj | واژ")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]

namespace Vaaj {
    public sealed class Settings {
        public int width {get;set;} = 470;
        public int height {get;set;} = 565;
        public bool persian {get;set;} = true;
        public bool custom {get;set;} = true;
        public string[] keys {get;set;} = new[]{"Ctrl+Alt+1","Ctrl+Alt+2","Ctrl+Alt+3","Ctrl+Alt+4"};
        public bool Valid() => width>=360 && width<=950 && height>=380 && height<=970 && keys!=null &&
          keys.Length==4 && keys.Distinct().Count()==4 &&
          keys.All(k=>k!=null && Regex.IsMatch(k,@"^(?:Ctrl\+(?:Alt\+)?(?:Shift\+)?|Alt\+(?:Shift\+)?)(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$"));
    }
    public sealed class MessageData {
        public int id {get;set;}
        public string op {get;set;}
        public string link {get;set;}
        public Settings config {get;set;}
    }
    static class Native {
        [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hwnd,int id,uint mod,uint key);
        [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hwnd,int id);
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr handle);
        [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr handle,out uint pid);
        [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    }
    sealed class SelectionTooLongException:Exception {}
    static class Selection {
        // Read a selection without an injected Ctrl+C, clipboard or keyboard hook.
        public static string Read(IntPtr foreground) {
            if(foreground==IntPtr.Zero || Native.GetForegroundWindow()!=foreground)return "";
            uint pid; Native.GetWindowThreadProcessId(foreground,out pid);
            try {
                var focused=AutomationElement.FocusedElement;
                if(focused!=null && focused.Current.IsPassword)return "";
                if(focused!=null && focused.Current.ProcessId==(int)pid) {
                    var n=focused;
                    for(int i=0;n!=null && i<4;i++) {
                        if(n.Current.ProcessId!=(int)pid || n.Current.IsPassword)return "";
                        object raw;
                        if(n.TryGetCurrentPattern(TextPattern.Pattern,out raw)) {
                            var ranges=((TextPattern)raw).GetSelection();
                            if(ranges.Length>0) {
                                string value=ranges[0].GetText(321).Trim();
                                if(value.Length>0 && Native.GetForegroundWindow()==foreground)return value;
                            }
                        }
                        n=TreeWalker.ControlViewWalker.GetParent(n);
                    }
                }
            } catch(Exception) { /* Word's object model is a second, read-only path. */ }
            object app=null,selection=null,window=null,range=null;
            try {
                if(Native.GetForegroundWindow()!=foreground)return "";
                using(var proc=Process.GetProcessById((int)pid)) {
                    if(!String.Equals(proc.ProcessName,"WINWORD",StringComparison.OrdinalIgnoreCase))return "";
                }
                app=Marshal.GetActiveObject("Word.Application");
                window=((dynamic)app).ActiveWindow;
                if((int)((dynamic)window).Hwnd!=foreground.ToInt32())return "";
                selection=((dynamic)window).Selection;
                if((int)((dynamic)selection).Type==1)return "";
                range=((dynamic)selection).Range;
                int length=(int)((dynamic)range).End-(int)((dynamic)range).Start;
                if(length<=0||Native.GetForegroundWindow()!=foreground)return "";
                if(length>320)throw new SelectionTooLongException();
                return ((string)((dynamic)range).Text??"").Trim(' ','\a','\t','\n','\r');
            } catch(SelectionTooLongException){throw;}catch(Exception) {return "";}
            finally {
                foreach(object v in new[]{range,selection,window,app})
                    if(v!=null && Marshal.IsComObject(v)) Marshal.ReleaseComObject(v);
            }
        }
    }
    sealed class MainForm : Form {
        const string Origin="https://vaaj.invalid/";
        const string Home=Origin+"index.html";
        static readonly string[] Sources={"abadis","oxford","cambridge","movie"};
        static readonly string[] Hosts={"abadis.ir","www.oxfordlearnersdictionaries.com","dictionary.cambridge.org","getyarn.io","clip.cafe"};
        static readonly string Dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Vaaj");
        static readonly string ConfigPath=Path.Combine(Dir,"settings.json");
        readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=12000000};
        readonly WebView2 web=new WebView2{Dock=DockStyle.Fill};
        readonly NotifyIcon tray=new NotifyIcon();
        readonly HttpClient http=new HttpClient(new HttpClientHandler {
          UseCookies=false,AllowAutoRedirect=false,AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate
        }) {Timeout=TimeSpan.FromSeconds(15),MaxResponseContentBufferSize=4500000};
        Settings settings=new Settings();
        bool ready=false,quitting=false,capturing=false;
        string warning="";
        
        public MainForm() {
            Directory.CreateDirectory(Dir);
            try {
                if(File.Exists(ConfigPath)){
                    var s=json.Deserialize<Settings>(File.ReadAllText(ConfigPath,Encoding.UTF8));if(s.Valid())settings=s;
                }
            } catch {warning="تنظیمات خوانده نشد. میان‌برهای پیش‌فرض فعال شدند.";}
            Text="واژ  |  واژه و دیالوگ";
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition=FormStartPosition.CenterScreen;
            MinimumSize=new Size(350,360);
            AutoScaleMode=AutoScaleMode.None;
            ResizeToSettings();
            var menu=new ContextMenuStrip{RightToLeft=RightToLeft.Yes};
            menu.Items.Add("باز کردن واژ",null,(s,e)=>Present());
            menu.Items.Add("تنظیمات",null,(s,e)=>{Present();if(ready)web.CoreWebView2.ExecuteScriptAsync("if(document.getElementById('settings').hidden)document.getElementById('gear').click()");});
            menu.Items.Add("خروج",null,(s,e)=>{quitting=true;Close();});
            tray.Text="واژ | Vaaj";tray.Icon=Icon;tray.ContextMenuStrip=menu;tray.Visible=true;
            tray.MouseClick+=(s,e)=>{if(e.Button==MouseButtons.Left)Present();};
            Controls.Add(web);
            Shown+=Initialize;
            FormClosing+=(s,e)=>{
                if(!quitting && e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Conceal();return;}
                Unregister();tray.Visible=false;tray.Dispose();http.Dispose();
            };
            Activated+=(s,e)=>{if(ready)Unregister();};
            Deactivate+=(s,e)=>{if(ready && !quitting)Register(settings);};
        }
        void ResizeToSettings(){
            var area=Screen.FromPoint(Cursor.Position).WorkingArea;
            ClientSize=new Size(Math.Min(settings.width,area.Width-20),Math.Min(settings.height,area.Height-50));
            Location=new Point(Math.Max(area.Left,Math.Min(Left,area.Right-Width)),Math.Max(area.Top,Math.Min(Top,area.Bottom-Height)));
        }
        void Present(){
            if(!Visible)Show();
            if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
            Activate();Native.SetForegroundWindow(Handle);web.Focus();
        }
        void Conceal(){
            if(ready)Send(new{ @event="lookup",hidden=true });
            Hide();
            if(ready)Register(settings);
        }
        void Unregister(){for(int i=0;i<4;i++)Native.UnregisterHotKey(Handle,810+i);}
        string Register(Settings s){
            Unregister();var bad=new List<string>();
            for(int i=0;i<4;i++){
                string spec=s.keys[i],key=spec.Split('+').Last();
                uint mod=(uint)(0x4000|(spec.Contains("Alt+")?1:0)|(spec.Contains("Ctrl+")?2:0)|(spec.Contains("Shift+")?4:0));
                uint vk=key.Length==1?(uint)key[0]:(uint)(111+int.Parse(key.Substring(1)));
                if(!Native.RegisterHotKey(Handle,810+i,mod,vk))bad.Add(spec);
            }
            return bad.Count>0?"این میان‌برها در دسترس نیستند، ترکیب دیگری انتخاب کنید. "+String.Join(", ",bad):"";
        }
        protected override void WndProc(ref Message m){
            if(m.Msg==0x0312 && ready){
                int index=m.WParam.ToInt32()-810;
                if(index>=0 && index<4)ReadAndShow(index,Native.GetForegroundWindow());
                return;
            }
            base.WndProc(ref m);
        }
        async void ReadAndShow(int index,IntPtr target){
            if(capturing || target==Handle)return;
            capturing=true;
            
            string q=""; bool tooLong=false;
            try{
                var task=Task.Run(()=>Selection.Read(target));
                if(await Task.WhenAny(task,Task.Delay(1800))==task)q=await task;
            }catch(SelectionTooLongException){tooLong=true;}catch{}finally{capturing=false;}
            if(quitting||IsDisposed)return;
            string message="";
            if(tooLong || q.Length>320){q="";message="لطفاً بخش کوتاه‌تری انتخاب کنید.";}
            else if(String.IsNullOrWhiteSpace(q))message="متن انتخاب‌شده خوانده نشد. آن را در کادر جست‌وجو بچسبانید.";
            Present();Send(new{ @event="lookup",src=Sources[index],q,message });
        }
        async void Initialize(object sender,EventArgs e){
            try{
                CoreWebView2Environment.SetLoaderDllFolderPath(AppDomain.CurrentDomain.BaseDirectory);
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Dir,"WebView"));
                await web.EnsureCoreWebView2Async(env);
                var core=web.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping("vaaj.invalid",Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"web"),CoreWebView2HostResourceAccessKind.Deny);
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.IsPasswordAutosaveEnabled=false;
                core.Settings.IsGeneralAutofillEnabled=false;
                core.Settings.IsStatusBarEnabled=false;
                core.NavigationStarting+=(s,a)=>{if(a.Uri!=Home)a.Cancel=true;};
                core.NewWindowRequested+=(s,a)=>{a.Handled=true;};
                core.PermissionRequested+=(s,a)=>a.State=CoreWebView2PermissionState.Deny;
                core.WebMessageReceived+=Receive;
                core.NavigationCompleted+=(s,a)=>{if(!a.IsSuccess)MessageBox.Show("بارگذاری رابط واژ ممکن نشد. پوشهٔ web را کنار برنامه نگه دارید.");};
                if(!Directory.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"web")))throw new FileNotFoundException("web");
                core.Navigate(Home);
            }catch(Exception ex){
                MessageBox.Show("واژ اجرا نشد. تمام فایل‌ها را استخراج و Microsoft Edge WebView2 Runtime را نصب کنید.\n"+ex.Message,"Vaaj",MessageBoxButtons.OK,MessageBoxIcon.Warning);
                quitting=true;Close();
            }
        }
        static Uri Safe(string link){
            Uri uri;
            if(!Uri.TryCreate(link,UriKind.Absolute,out uri)||uri.Scheme!="https"||!uri.IsDefaultPort||uri.UserInfo.Length!=0||!Hosts.Contains(uri.IdnHost))
                throw new InvalidOperationException("نشانی منبع معتبر نیست.");
            return uri;
        }
        async Task<string> Fetch(string link){
            Uri uri=Safe(link);
            for(int i=0;i<5;i++){
                using(var request=new HttpRequestMessage(HttpMethod.Get,uri)){
                    request.Headers.UserAgent.ParseAdd("Vaaj/1.0 (Windows; on-demand dictionary reader)");
                    request.Headers.Accept.ParseAdd("text/html, application/xhtml+xml");
                    using(var res=await http.SendAsync(request)){
                        if((int)res.StatusCode>=300&&(int)res.StatusCode<400 && res.Headers.Location!=null){
                            uri=Safe(new Uri(uri,res.Headers.Location).AbsoluteUri);continue;
                        }
                        if(!res.IsSuccessStatusCode)throw new InvalidOperationException("سایت پاسخ نداد (HTTP "+(int)res.StatusCode+").");
                        return Encoding.UTF8.GetString(await res.Content.ReadAsByteArrayAsync());
                    }
                }
            }
            throw new InvalidOperationException("مسیر صفحه تغییر کرده است.");
        }
        void Send(object value){
            if(!quitting && !IsDisposed && web.CoreWebView2!=null)web.CoreWebView2.PostWebMessageAsJson(json.Serialize(value));
        }
        void Save(Settings s){
            if(s==null||!s.Valid())throw new InvalidOperationException("تنظیمات معتبر نیست.");
            string conflict=Register(s);
            try{
                if(conflict!="")throw new InvalidOperationException(conflict);
                File.WriteAllText(ConfigPath,json.Serialize(s),Encoding.UTF8);
                settings=s;ResizeToSettings();
            }finally{if(ContainsFocus)Unregister();else Register(settings);}
        }
        async void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
            if(e.Source!=Home)return;
            int id=0;
            try{
                var m=json.Deserialize<MessageData>(e.WebMessageAsJson);
                id=m.id;object value=true;
                switch(m.op){
                    case "start":
                        warning+=Register(settings);if(ContainsFocus)Unregister();ready=true;
                        value=new{config=settings,warning};break;
                    case "fetch":value=await Fetch(m.link);break;
                    case "save":Save(m.config);break;
                    case "open":Process.Start(new ProcessStartInfo(Safe(m.link).AbsoluteUri){UseShellExecute=true});break;
                    case "pin":TopMost=!TopMost;value=TopMost;break;
                    case "hide":Conceal();break;
                    default:return;
                }
                Send(new{id,value});
            }catch(Exception ex){
                Send(new{id,error=ex is InvalidOperationException?ex.Message:"درخواست انجام نشد. اتصال اینترنت و فایل‌های برنامه را بررسی کنید."});
            }
        }
    }
    static class Program {
        [STAThread] static void Main(){
            bool created;
            using(var mutex=new Mutex(true,@"Local\Vaaj.WordAndDialogue.v1",out created)){
                if(!created){MessageBox.Show("واژ در حال اجراست. روی نماد آن کنار ساعت بزنید.","Vaaj");return;}
                Native.SetProcessDPIAware();
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm());
            }
        }
    }
}
