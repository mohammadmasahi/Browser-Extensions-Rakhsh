browser.action.onClicked.addListener(() => {
  browser.tabs.create({ url: browser.runtime.getURL("report.html") }).catch(error => {
    console.error("Unable to open the device security checklist.", error);
  });
});
