/* Rezka Clean 0.1.0: reversible interface-only customization */
(function () {
  'use strict';
  if (window.__rezkaClean) return;
  window.__rezkaClean = true;
  var hidden = /^(торренты|торрент|torrents|torrent|torrserver|iptv|тв каналы|телеканалы|трейлеры|trailers|парсер|parser|torrent server|торрент сервер)$/i;
  function clean() {
    var nodes = document.querySelectorAll('.menu__item, .settings-folder, .full-start__button');
    for (var i=0;i<nodes.length;i++) {
      var el=nodes[i];
      var label=el.querySelector('.menu__text, .settings-folder__name, .full-start__button-text');
      var title=(label ? label.textContent : el.textContent).replace(/\s+/g,' ').trim();
      if (hidden.test(title) && !el.classList.contains('focus')) el.classList.add('rezka-clean-hidden');
    }
  }
  function init() {
    var style=document.createElement('style');
    style.textContent='.rezka-clean-hidden{display:none!important}';
    document.head.appendChild(style);
    clean();
    var pending=false;
    new MutationObserver(function(){if(!pending){pending=true;setTimeout(function(){pending=false;clean();},100);}}).observe(document.body,{childList:true,subtree:true});
  }
  if(document.body) init(); else document.addEventListener('DOMContentLoaded',init);
})();
