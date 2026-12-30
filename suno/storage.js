const hasKey=()=>!!sessionStorage.suno
async function saveKey(k){sessionStorage.suno=k}
async function loadKey(){return sessionStorage.suno||''}
async function removeKey(){sessionStorage.removeItem('suno')}
document.getElementById('privacy').textContent='This tab remembers your key until you close it. Your text goes to Gemini for speech. Enhanced sync also sends generated audio to Gemini for timing. API usage may incur charges.'
