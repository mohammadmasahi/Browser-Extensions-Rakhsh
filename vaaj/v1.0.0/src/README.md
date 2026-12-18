# Vaaj 1.0.0

Vaaj (واژ) is an on-demand Persian dictionary and movie-quote reader. The portable Windows app and the two extensions use the same local HTML, CSS and JavaScript. No server, personal API key, browser automation, ads or telemetry are needed at run time.

## Build both browser extensions

Run `python build.py dist` with Python 3.9 or later. Load the generated Chrome folder as an unpacked extension or the Firefox manifest as a temporary add-on. The script embeds the two provider icons in the content script and removes the Windows host bridge from the browser bundles. The Windows application and each browser keep their own settings.

## Build the Windows x64 application

Install a current .NET SDK, then run `dotnet build windows/Vaaj.csproj -c Release`. NuGet supplies the pinned .NET Framework 4.8 references and Microsoft WebView2 1.0.2903.40. Keep the executable, configuration file, WinForms and Core assemblies, x64 WebView2Loader.dll, license and web folder together. The release executable in this download was compiled directly using Roslyn 4.8.0 with the same reference assemblies and native loader. The project file offers a local rebuild path. Microsoft Edge WebView2 Runtime and .NET Framework 4.8 must exist on the user's PC.

The form registers global shortcuts via RegisterHotKey while in the background. The active app handles its own keyboard events, so the settings page can capture a new shortcut. UI Automation TextPattern and Word's object model read only the selection on demand. No process-global keyboard hook, clipboard access, auto-start entry, background web crawler or local service is installed. Manual entry remains available for applications that do not provide a readable selection.

## Verification

Open `tests/reader.html` in a browser to run 16 offline checks with synthetic HTML. If local file navigation is restricted, use a test web server serving the source directory. Use Mozilla web-ext to validate the Firefox build. To test a live site, select a single word such as book or a phrase such as How are you? in an ordinary web page and compare against the original entry links.

The release was compiled on Linux. Firefox temporary installation, word and phrase menus, shortcut launch, password-field exclusion, parser tests, and Chromium-based UI tests with recorded responses were exercised. WebView2 messages were simulated in the interface test. Native Windows and Word execution and an installed Chrome extension were unavailable. Cambridge returned HTTP 520 from the build network and its reader was tested with sample markup only. Provider layout, availability, access rules, and browser playback restrictions may change.

## Sources and licenses

- https://abadis.ir/ — English to Persian and Persian to English entries
- https://www.oxfordlearnersdictionaries.com/ and https://dictionary.cambridge.org/ — English definitions, usage and examples
- https://getyarn.io/ and https://clip.cafe/ — phrase matching and public clip metadata
- Provider marks are their owners’ property, used here to identify their respective sources. The Oxford and Cambridge icons are PNG exports of their official favicons at https://www.oxfordlearnersdictionaries.com/external/images/favicon.ico and https://dictionary.cambridge.org/favicon.ico. No affiliation or endorsement is implied.
- The two bundled Arabic-script weights of Vazirmatn use the SIL Open Font License in web/Vazirmatn.LICENSE.txt.
- Microsoft WebView2 SDK redistributables in the Windows folder include Microsoft's LICENSE.txt.

No video library or dictionary database is distributed. Respect the source sites’ terms, publishing rules and third-party rights before redistribution.
