(() => {
  const input=document.getElementById('server-url'),message=document.getElementById('message');
  let remembered='';
  try {remembered=localStorage.getItem('aetheria-online-server') || '';} catch {}
  input.value=window.AETHERIA_SERVER_URL || remembered;
  if(window.AETHERIA_SERVER_URL) document.getElementById('configured-note').textContent='Bản tải về này đã có địa chỉ server chung. Nhấn Vào game online để bắt đầu.';
  document.getElementById('connect').addEventListener('submit',event=>{
    event.preventDefault();
    try {
      const url=new URL(input.value.trim());
      const host=url.hostname.replace(/^\[|\]$/g,'');
      if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.pathname!=='/' || host==='localhost' || host==='::1' || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) throw Error();
      if(navigator.onLine===false) {message.textContent='Bạn đang mất mạng. Hãy kết nối Internet rồi thử lại.';return;}
      try {localStorage.setItem('aetheria-online-server',url.origin);} catch {}
      message.textContent='Đang mở máy chủ online…';
      window.location.assign(url.origin+'/');
    } catch {message.textContent='Nhập link HTTPS công khai do chủ game cung cấp, không dùng địa chỉ IP LAN hoặc localhost.';}
  });
})();
