// EP2 发布版素材加载：base64 同步还原（不做占位预载、不门控点击）
(function(){
  function blobUrl(b64,type){var bin=atob(b64),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return URL.createObjectURL(new Blob([arr],{type:type}));}
  window.EP2={url:function(name){return (window.EP2_ASSETS||{})[name]||('assets/'+name);}};
  document.querySelectorAll('[data-asset]').forEach(function(el){el.src=EP2.url(el.getAttribute('data-asset'));});
  var v=document.getElementById('story-video');
  if(v&&window.EP2_VIDEO_B64){v.src=blobUrl(window.EP2_VIDEO_B64,'video/mp4');}
})();
