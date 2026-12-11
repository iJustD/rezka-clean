/* HDRezka catalog adapter for Lampa. Catalog transport: Rezka Client 0.1.16. */
(function () {
  'use strict';
  var key = 'rezka_catalog', labels = { watching:'Смотрят сейчас', films:'Фильмы', series:'Сериалы', cartoons:'Мультфильмы', animation:'Аниме' };
  function start() {
    if (Lampa.Api.sources[key]) return;
    var net = new Lampa.Reguest(), tmdb = Lampa.Api.sources.tmdb;
    if (window.RezkaCatalogAddress) Lampa.Storage.set('rezka_catalog_address',window.RezkaCatalogAddress);
    function read(method, params, ok, fail) {
      var host = Lampa.Storage.get('rezka_catalog_address','').replace(/\/+$/, '');
      if (!host) { Lampa.Noty.show('Укажи адрес сервера HDRezka в основных настройках'); return fail(); }
      var query = Object.keys(params).map(function(k){return k+'='+encodeURIComponent(params[k]);}).join('&');
      net.timeout(30000);
      net.silent(host+'/'+method+'?'+query, ok, function(xhr){Lampa.Noty.show('HDRezka: '+((xhr.responseJSON || {}).error || 'сервер каталога недоступен')); fail();});
    }
    function unpack(row) {
      var year=(row.meta || '').match(/(?:19|20)\d{2}/), tv=row.type==='series';
      var c={source:key,id:row.id,title:row.title,img:row.poster,poster:row.poster,overview:row.meta, original_title:row.title, type:tv?'tv':'movie',rezka_url:row.url};
      if(tv){c.name=row.title;c.original_name=row.title;}
      if(year)c[tv?'first_air_date':'release_date']=year[0]+'-01-01';
      return c;
    }
    function list(p,ok,fail) {
      var page=p.page || 1, section=p.url || 'watching', search=section==='search';
      var category=labels[section] && section!=='watching'?section:'';
      var q=p.query || '';
      if(search){try{q=decodeURIComponent(q);}catch(ignore){}}
      read(search?'search':'catalog',search?{page:page,query:q}:{page:page,category:category,sort:section==='watching'?'watching':'new'},function(data){
        ok({title:search?'HDRezka':labels[section],url:section,source:key,page:data.page,total_pages:data.page+(data.hasMore?1:0),results:data.items.map(unpack)});
      },fail);
    }
    function rows(p,ok,fail){
      var sections=p.url==='tv'?['series','animation']:p.url==='movie'?['films','cartoons']:Object.keys(labels);
      var parts=sections.map(function(s){return function(done){list({url:s},done,function(){done();});};});
      function more(done,empty){Lampa.Api.partNext(parts,3,done,empty);}
      more(ok,fail); return more;
    }
    function search(p,ok){list({url:'search',query:p.query,page:p.page},function(r){ok(r.results.length?[r]:[]);},function(){ok([]);});}
    function normalize(s){return String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();}
    function full(p,ok,fail){
      var c=p.card || {}, type=c.name?'tv':'movie', year=(c.release_date || c.first_air_date || '').slice(0,4);
      tmdb.search({query:encodeURIComponent(c.title || c.name),page:1},function(groups){
        var pool=[];
        groups.forEach(function(g){if(g.type===type)pool=pool.concat(g.results);});
        var exact=pool.filter(function(m){return [m.title,m.name,m.original_title,m.original_name].some(function(v){return normalize(v)===normalize(c.title);}) && (!year || (m.release_date || m.first_air_date || '').slice(0,4)===year);});
        function open(m){tmdb.full({method:type,id:m.id,source:'tmdb',card:m},ok,fail);}
        if(exact.length===1)return open(exact[0]);
        if(!pool.length){Lampa.Noty.show('Карточка «'+c.title+'» не найдена в TMDB');return fail();}
        Lampa.Select.show({title:'Выбери «'+c.title+'»',items:pool.map(function(m){return {title:(m.title||m.name)+' ('+(m.release_date||m.first_air_date||'?').slice(0,4)+')',movie:m};}),onSelect:function(i){open(i.movie);},onBack:function(){fail();Lampa.Activity.backward();}});
      },fail);
    }
    function menu(p,ok){ok(Object.keys(labels).map(function(k){return {id:k,url:k,title:labels[k]};}));}
    var source={main:rows,category:rows,list:list,full:full,search:search,menu:menu,menuCategory:menu,clear:function(){net.clear();},seasons:tmdb.seasons,person:tmdb.person,collections:tmdb.collections,
      discovery:function(){return {title:'HDRezka',params:{save:true},search:search,onCancel:source.clear,onSelect:function(p,close){close();Lampa.Activity.push({component:'full',source:key,id:p.element.id,card:p.element,method:p.element.type});},onMore:function(p,close){close();Lampa.Activity.push({component:'category_full',url:'search',source:key,query:encodeURIComponent(p.query),page:2,title:'HDRezka'});}};}};
    Lampa.Api.sources[key]=source;
    var options=Lampa.Params.values.source;
    options[key]='HDRezka';
    Lampa.SettingsApi.addParam({component:'main',param:{name:'rezka_catalog_address',type:'input',default:''},field:{name:'Адрес сервера HDRezka',description:'http://IP-компьютера:18746'}});
    if(!Lampa.Storage.get('rezka_catalog_initialized',false)){
      Lampa.Storage.set('source',key);Lampa.Storage.set('rezka_catalog_initialized',true);
    }
  }
  if(window.appready)start();else Lampa.Listener.follow('app',function(e){if(e.type==='ready')start();});
})();
