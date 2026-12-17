// Label every download link so that GoatCounter counts clicks on it.
// Each one appears in the GoatCounter dashboard as an event, e.g. "download: AcademicCV.pdf".
// Load this file just before GoatCounter's own count.js, at the end of the page.

const DOWNLOAD_TYPES = /\.(pdf|pptx|docx|do|ado|r|dta|ipynb|css|js)$/i;

document.querySelectorAll("a[href]").forEach(link => {
  const path = decodeURIComponent(link.pathname);
  const onThisSite = link.hostname === location.hostname;
  if (onThisSite && DOWNLOAD_TYPES.test(path)) {
    const fileName = path.split("/").pop();
    link.dataset.goatcounterClick = "download: " + fileName;
    link.dataset.goatcounterTitle = fileName;
  }
});
