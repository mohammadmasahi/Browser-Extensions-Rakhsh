"""Build both unpacked WebExtensions. Requires only Python 3.9+."""
from pathlib import Path
import base64, json, shutil,sys
src=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else src.parent/'dist'
img=src/'web/img'
logos={k:'data:image/png;base64,'+base64.b64encode((img/(k+'.png')).read_bytes()).decode() for k in ('oxford','cambridge')}
for firefox in (False,True):
    name='Firefox' if firefox else 'Chrome'
    dest=out/name
    shutil.copytree(src/'web',dest,dirs_exist_ok=True)
    bridge=(src/'web/bridge.js').read_text(encoding='utf-8')
    bridge=bridge[:bridge.index('  // BEGIN WINDOWS')]+"""  let onLookup;
  const rpc=()=>Promise.reject(Error("Windows only"));
"""+bridge[bridge.index('  async function start(handler)'):]
    (dest/'bridge.js').write_text(bridge,encoding='utf-8')
    (dest/'content.js').write_text((src/'extension/content.js').read_text(encoding='utf-8').replace('__LOGOS__',json.dumps(logos)),encoding='utf-8')
    shutil.copy2(src/'extension/background.js',dest)
    data={
      "manifest_version":3,"name":"واژ | واژه و دیالوگ","version":"1.0.0",
      "description":"جست‌وجو در دیکشنری آبادیس، آکسفورد و کمبریج و تماشای دیالوگ‌های انگلیسی با راست‌کلیک یا میان‌بر.",
      "permissions":["storage","menus" if firefox else "contextMenus"],
      "host_permissions":["https://"+h+"/*" for h in ["abadis.ir","www.oxfordlearnersdictionaries.com","dictionary.cambridge.org","getyarn.io","clip.cafe","y.getyarn.io","y.yarn.co"]],
      "icons":{"16":"img/icon16.png","32":"img/icon32.png","48":"img/icon48.png","128":"img/logo.png"},
      "action":{"default_title":"واژ | جست‌وجو و تنظیمات"},
      "options_ui":{"page":"index.html#settings","open_in_tab":True},
      "background":{"scripts":["common.js","background.js"]} if firefox else {"service_worker":"background.js"},
      "content_scripts":[{"matches":["http://*/*","https://*/*","file:///*"],"js":["common.js","content.js"],"run_at":"document_start","all_frames":True}]
    }
    if firefox:
        data["browser_specific_settings"]={"gecko":{"id":"vaaj-word-dialogue@vaaj.local","strict_min_version":"142.0","data_collection_permissions":{"required":["websiteContent"]}}}
    else: data["minimum_chrome_version"]="111"
    (dest/'manifest.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    print(dest)
