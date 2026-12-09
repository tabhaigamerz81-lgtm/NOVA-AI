const $ = (id) => document.getElementById(id);
const messagesEl = $("messages");
const input = $("messageInput");
const form = $("chatForm");
const sendButton = $("sendButton");
const welcome = $("welcome");
let mode = "assistant";
let history = [];
let pdfText = "";
let busy = false;
const modeNames = {assistant:"AI Assistant",study:"Study tutor",code:"Code assistant",translator:"Translator",writer:"Writing studio",quiz:"Quiz generator",planner:"Study planner"};

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function setMode(next) {
  mode = next;
  document.querySelectorAll(".nav-item[data-mode]").forEach(btn => btn.classList.toggle("active", btn.dataset.mode === mode));
  $("topMode").textContent = modeNames[mode] || "AI Assistant";
  $("sidebar").classList.remove("open");
  input.placeholder = `Message NOVA ${modeNames[mode] || ""}...`;
}
function addMessage(role, text, loading = false) {
  welcome.hidden = true;
  const row = document.createElement("div"); row.className = `message ${role}`;
  const avatar = document.createElement("div"); avatar.className = "message-avatar"; avatar.textContent = role === "user" ? "Y" : "✦";
  const content = document.createElement("div"); content.className = "bubble"; content.textContent = text;
  if (loading) content.classList.add("typing");
  row.append(avatar, content); messagesEl.append(row);
  $("chatArea").scrollTop = $("chatArea").scrollHeight;
  return content;
}
function resetChat() {
  history = []; messagesEl.replaceChildren(); welcome.hidden = false;
  toast("New conversation started");
}
async function sendMessage(text) {
  text = text.trim();
  if (!text || busy) return;
  busy = true; sendButton.disabled = true; input.value = ""; input.style.height = "auto";
  addMessage("user", text);
  const loading = addMessage("assistant", "NOVA is thinking…", true);
  let prompt = text;
  if (pdfText) prompt = `Use the following PDF content as context. Answer based on it and say if the answer is not in the document.\n\nPDF CONTENT:\n${pdfText.slice(0, 45000)}\n\nQUESTION:\n${text}`;
  try {
    const response = await fetch("/api/chat", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message:prompt, history, mode})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    loading.classList.remove("typing"); loading.textContent = data.answer;
    history.push({role:"user",text:prompt},{role:"model",text:data.answer});
    if (history.length > 24) history = history.slice(-24);
    const actions = document.createElement("div"); actions.className = "bubble-actions";
    const copy = document.createElement("button"); copy.className = "copy-btn"; copy.textContent = "▢ Copy response";
    copy.onclick = async () => { await navigator.clipboard.writeText(data.answer); toast("Copied to clipboard"); };
    actions.append(copy); loading.append(actions);
  } catch (error) {
    loading.classList.remove("typing"); loading.textContent = `⚠ ${error.message}`;
  } finally {
    busy = false; sendButton.disabled = false; input.focus();
    $("chatArea").scrollTop = $("chatArea").scrollHeight;
  }
}
form.addEventListener("submit", e => { e.preventDefault(); sendMessage(input.value); });
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
});
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight,160)+"px"; });
document.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => setMode(btn.dataset.mode)));
document.querySelectorAll(".suggestion").forEach(btn => btn.addEventListener("click", () => { input.value = btn.dataset.prompt; form.requestSubmit(); }));
$("newChat").addEventListener("click", resetChat);
$("clearButton").addEventListener("click", resetChat);
$("menuButton").addEventListener("click", () => $("sidebar").classList.toggle("open"));

const notes = $("notesText");
notes.value = localStorage.getItem("nova-notes") || "";
let noteTimer;
notes.addEventListener("input", () => {
  $("saveStatus").textContent = "Saving…";
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { localStorage.setItem("nova-notes", notes.value); $("saveStatus").textContent = "Saved locally"; }, 350);
});
$("notesButton").addEventListener("click", () => $("notesPanel").classList.add("open"));
$("closeNotes").addEventListener("click", () => $("notesPanel").classList.remove("open"));
$("downloadNotes").addEventListener("click", () => {
  const blob = new Blob([notes.value], {type:"text/plain"});
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  a.href=url; a.download="nova-notes.txt"; a.click(); URL.revokeObjectURL(url);
});

$("pdfButton").addEventListener("click", () => $("pdfInput").click());
$("removePdf").addEventListener("click", () => {
  pdfText = ""; $("attachmentChip").hidden = true; $("pdfInput").value = ""; toast("PDF removed");
});
$("pdfInput").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  if (file.type !== "application/pdf") { toast("Please choose a PDF file"); return; }
  if (file.size > 12 * 1024 * 1024) { toast("PDF must be smaller than 12 MB"); return; }
  try {
    if (!window.pdfjsLib) throw new Error("PDF reader library could not load. Check your internet connection.");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const bytes = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({data:bytes}).promise;
    let all = "";
    for (let pageNo=1; pageNo<=Math.min(pdf.numPages,50); pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      all += content.items.map(item=>item.str).join(" ") + "\n";
    }
    pdfText = all.slice(0,45000);
    $("fileName").textContent = `${file.name} (${pdf.numPages} pages)`;
    $("attachmentChip").hidden = false;
    toast("PDF ready — ask a question about it");
  } catch (err) { toast(err.message || "Could not read this PDF"); }
});
fetch("/api/status").then(r=>r.json()).then(data=>{
  if (!data.configured) toast("Setup needed: add your Gemini API key to .env");
}).catch(()=>{});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
