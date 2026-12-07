/* ============================================================
   レコード棚 - トップページ（記事一覧）の表示ロジック

   絞り込み・並び替えの状態は URL クエリ（?q=&cat=&genre=&shop=&sort=）と
   同期するので、絞り込んだ棚のままリンクを共有したり、
   ブラウザバックで戻ってきたりできます。
   ============================================================ */
var ALL_RECORDS = [];   /* records.json の順（古い→新しい） */
var FEED = [];          /* 新着順（新しい→古い） */
var BROAD = "";         /* ジャンルチップで選んだ大きな分類 */

function renderStats(list){
  var withPrice = list.filter(function(r){ return typeof r.price === "number"; });
  var total = withPrice.reduce(function(sum, r){ return sum + r.price; }, 0);
  var shops = list.map(function(r){ return r.shop; }).filter(function(s){ return s; });
  var uniqueShops = shops.filter(function(s, i){ return shops.indexOf(s) === i; });

  document.getElementById("statCount").textContent = list.length + "枚";
  document.getElementById("statSpent").textContent = withPrice.length ? yen(total) : "―";
  document.getElementById("statAvg").textContent = withPrice.length ? yen(Math.round(total / withPrice.length)) : "―";
  document.getElementById("statShops").textContent = uniqueShops.length + "軒";
}

/* 棚の構成をジャンル別の帯グラフで見せる。クリックでそのジャンルに絞り込む */
function renderGenreBar(list){
  var el = document.getElementById("genreBar");
  if(!list.length){ el.innerHTML = ""; return; }
  var counts = {};
  list.forEach(function(r){ var b = broadGenre(r.genre); counts[b] = (counts[b] || 0) + 1; });
  var present = BROAD_GENRES.filter(function(b){ return counts[b]; });
  var themeOf = {};
  list.forEach(function(r){ themeOf[broadGenre(r.genre)] = r.theme; });

  var segs = present.map(function(b){
    var pct = (counts[b] / list.length * 100).toFixed(1);
    return '<span data-theme="'+escHtml(themeOf[b])+'" style="width:'+pct+'%" title="'+escHtml(b)+' '+counts[b]+'枚"></span>';
  }).join("");
  /* 帯の各セグメントは、そのジャンルの代表レコードのテーマ色で塗る */
  var legend = present.map(function(b){
    return '<button type="button" data-broad="'+escHtml(b)+'" data-theme="'+escHtml(themeOf[b])+'">' +
      '<span class="dotty" aria-hidden="true"></span>'+escHtml(b)+' <b>'+counts[b]+'枚</b></button>';
  }).join("");
  el.innerHTML = '<div class="genrebar-track" aria-hidden="true">'+segs+'</div>' +
    '<div class="genrebar-legend">'+legend+'</div>';
  Array.prototype.forEach.call(el.querySelectorAll("[data-broad]"), function(btn){
    btn.addEventListener("click", function(){ setBroad(btn.getAttribute("data-broad")); });
  });
}

function populateFilters(list){
  var shopSel = document.getElementById("shopFilter");
  var shops = list.map(function(r){ return r.shop; }).filter(function(s){ return s; });
  var uniqueShops = shops.filter(function(s, i){ return shops.indexOf(s) === i; }).sort();
  shopSel.innerHTML = '<option value="">すべての購入先</option>' +
    uniqueShops.map(function(s){ return '<option value="'+escHtml(s)+'">'+escHtml(s)+'</option>'; }).join("");

  var genreSel = document.getElementById("genreFilter");
  var genres = list.map(function(r){ return r.genre; }).filter(function(s){ return s; });
  var uniqueGenres = genres.filter(function(s, i){ return genres.indexOf(s) === i; }).sort();
  genreSel.innerHTML = '<option value="">すべてのジャンル</option>' +
    uniqueGenres.map(function(g){ return '<option value="'+escHtml(g)+'">'+escHtml(g)+'</option>'; }).join("");
}

function renderChips(list){
  var counts = {};
  list.forEach(function(r){ var b = broadGenre(r.genre); counts[b] = (counts[b] || 0) + 1; });
  var themeOf = {};
  list.forEach(function(r){ themeOf[broadGenre(r.genre)] = r.theme; });
  var html = '<button type="button" class="chip" data-broad="" aria-pressed="'+(BROAD === "" ? "true" : "false")+'">すべて<span class="n">'+list.length+'</span></button>';
  BROAD_GENRES.filter(function(b){ return counts[b]; }).forEach(function(b){
    html += '<button type="button" class="chip" data-theme="'+escHtml(themeOf[b])+'" data-broad="'+escHtml(b)+'" aria-pressed="'+(BROAD === b ? "true" : "false")+'">'+escHtml(b)+'<span class="n">'+counts[b]+'</span></button>';
  });
  var el = document.getElementById("genreChips");
  el.innerHTML = html;
  Array.prototype.forEach.call(el.querySelectorAll("[data-broad]"), function(btn){
    btn.addEventListener("click", function(){ setBroad(btn.getAttribute("data-broad")); });
  });
}

function setBroad(b){
  BROAD = (BROAD === b) ? "" : b;
  renderChips(ALL_RECORDS);
  applyFiltersAndRender();
}

function metaLine(r){
  var bits = [];
  if(r.year) bits.push(r.year + "年");
  if(r.label) bits.push(r.label);
  return bits.join(" ・ ");
}

function renderFeatured(r){
  var el = document.getElementById("featured");
  if(!r){ el.innerHTML = ""; return; }
  var url = "post.html?id=" + encodeURIComponent(r.id);
  var shopPill = (r.shop || typeof r.price === "number")
    ? '<span class="pill">📍 <strong>'+escHtml(r.shop||"購入先未記入")+'</strong>'+(typeof r.price==="number" ? " ・ "+yen(r.price) : "")+'</span>'
    : '';
  el.innerHTML =
    '<div data-theme="'+escHtml(r.theme)+'">' +
      '<div class="feat-flag">New Arrival ─ 最新の一枚</div>' +
      '<div class="feat-card">' +
        '<a href="'+url+'" aria-label="'+escHtml(r.title)+' の記事を読む">'+coverHtml(r)+'</a>' +
        '<div class="feat-body">' +
          '<div class="pill-row"><span class="pill acc">'+escHtml(r.genre||"Record")+'</span>' +
            (r.pressing ? '<span class="pill">'+escHtml(r.pressing)+'</span>' : '') + '</div>' +
          '<h2><a href="'+url+'">'+escHtml(r.title)+'</a></h2>' +
          '<p class="feat-byline">'+escHtml(r.artist)+(metaLine(r) ? ' ・ '+escHtml(metaLine(r)) : '')+'</p>' +
          (r.highlight ? '<p class="feat-quote">'+escHtml(r.highlight)+'</p>' : '') +
          '<div class="feat-foot">' + shopPill +
            '<button type="button" class="listen-btn" data-listen="'+escHtml(r.id)+'">▶ この盤を試聴</button>' +
            '<a class="btn acc" href="'+url+'">記事を読む</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function postCardHtml(r){
  var url = "post.html?id=" + encodeURIComponent(r.id);
  var priceBadge = (typeof r.price === "number")
    ? '<span class="pill">📍 <strong>'+escHtml(r.shop||"購入先未記入")+'</strong> ・ '+yen(r.price)+'</span>'
    : '<span class="pill">購入情報 未記入</span>';
  var excerpt = r.highlight || (r.description ? r.description.slice(0, 70) + "…" : "");

  return (
    '<article class="pc" data-theme="'+escHtml(r.theme)+'">' +
      '<a href="'+url+'" aria-label="'+escHtml(r.title)+' の記事を読む">'+coverHtml(r)+'</a>' +
      '<div class="pc-body">' +
        '<div class="pc-tags"><span class="pill acc">'+escHtml(broadGenre(r.genre))+'</span>' +
          (r.format ? '<span class="pill">'+escHtml(r.format)+'</span>' : '') + '</div>' +
        '<h2 class="pc-title"><a href="'+url+'">'+escHtml(r.title)+'</a></h2>' +
        '<p class="pc-byline">'+escHtml(r.artist)+(metaLine(r) ? ' ・ '+escHtml(metaLine(r)) : '')+'</p>' +
        '<p class="pc-excerpt">'+escHtml(excerpt)+'</p>' +
        '<div class="pc-foot">'+priceBadge+'<span style="display:flex;gap:12px;align-items:center"><button type="button" class="listen-btn" data-listen="'+escHtml(r.id)+'">▶ 試聴</button><a class="readmore" href="'+url+'">読む →</a></span></div>' +
      '</div>' +
    '</article>'
  );
}

function renderGrid(list){
  var grid = document.getElementById("grid");
  if(!list.length){
    grid.innerHTML = '<div class="empty"><p>該当するレコードは棚にありませんでした。</p>' +
      '<button type="button" class="clear-btn" onclick="clearAllFilters()">絞り込みをリセット</button></div>';
    return;
  }
  grid.innerHTML = list.map(postCardHtml).join("");
}

function currentState(){
  return {
    q: document.getElementById("search").value.trim(),
    cat: BROAD,
    genre: document.getElementById("genreFilter").value,
    shop: document.getElementById("shopFilter").value,
    sort: document.getElementById("sortBy").value
  };
}
function isDefaultState(s){
  return !s.q && !s.cat && !s.genre && !s.shop && s.sort === "added";
}
function syncUrl(s){
  var params = new URLSearchParams();
  if(s.q) params.set("q", s.q);
  if(s.cat) params.set("cat", s.cat);
  if(s.genre) params.set("genre", s.genre);
  if(s.shop) params.set("shop", s.shop);
  if(s.sort !== "added") params.set("sort", s.sort);
  var url = location.pathname + (params.toString() ? "?" + params.toString() : "");
  history.replaceState(null, "", url);
}
function restoreFromUrl(){
  var q = qs("q"), cat = qs("cat"), genre = qs("genre"), shop = qs("shop"), sort = qs("sort");
  if(q) document.getElementById("search").value = q;
  if(genre) document.getElementById("genreFilter").value = genre;
  if(shop) document.getElementById("shopFilter").value = shop;
  if(sort) document.getElementById("sortBy").value = sort;
  if(cat && BROAD_GENRES.indexOf(cat) !== -1) BROAD = cat;
}

function clearAllFilters(){
  document.getElementById("search").value = "";
  document.getElementById("genreFilter").value = "";
  document.getElementById("shopFilter").value = "";
  document.getElementById("sortBy").value = "added";
  BROAD = "";
  renderChips(ALL_RECORDS);
  applyFiltersAndRender();
  document.getElementById("search").focus();
}

function applyFiltersAndRender(){
  var s = currentState();
  var isDefault = isDefaultState(s);
  var q = s.q.toLowerCase();

  var list = FEED.filter(function(r){
    var matchesQ = !q || [r.title, r.artist, r.artistJa, r.label, r.genre, r.shop, r.shopArea, r.format, r.pressing].some(function(f){
      return f && String(f).toLowerCase().indexOf(q) !== -1;
    });
    var matchesBroad = !s.cat || broadGenre(r.genre) === s.cat;
    var matchesGenre = !s.genre || r.genre === s.genre;
    var matchesShop = !s.shop || r.shop === s.shop;
    return matchesQ && matchesBroad && matchesGenre && matchesShop;
  });

  list = list.slice().sort(function(a,b){
    if(s.sort === "artist") return String(a.artist).localeCompare(String(b.artist), "ja");
    if(s.sort === "title") return String(a.title).localeCompare(String(b.title), "ja");
    if(s.sort === "yearNew") return (b.year||0) - (a.year||0);
    if(s.sort === "yearOld") return (a.year||9999) - (b.year||9999);
    if(s.sort === "priceHigh") return (b.price||0) - (a.price||0);
    if(s.sort === "priceLow") return (a.price==null?Infinity:a.price) - (b.price==null?Infinity:b.price);
    return 0; /* added: FEED はすでに新着順 */
  });

  /* 絞り込み中は最新の一枚の特集枠を隠し、結果だけに集中させる */
  document.getElementById("featured").style.display = isDefault ? "" : "none";

  var shown = list;
  /* 通常表示では、最新の一枚は上のフィーチャー枠に出ているので一覧から除く */
  if(isDefault && list.length > 1){ shown = list.slice(1); }

  document.getElementById("resultCount").textContent =
    "棚の " + ALL_RECORDS.length + "枚中 " + shown.length + "枚を表示" + (isDefault && list.length > 1 ? "（最新の一枚は上に特集）" : "");
  document.getElementById("clearFilters").hidden = isDefault;
  syncUrl(s);
  renderGrid(shown);
}

function boot(records){
  ALL_RECORDS = records;
  FEED = records.slice().reverse();
  document.getElementById("heroLede").textContent = SITE.description;
  renderStats(ALL_RECORDS);
  renderGenreBar(ALL_RECORDS);
  populateFilters(ALL_RECORDS);
  restoreFromUrl();
  renderChips(ALL_RECORDS);
  renderFeatured(FEED[0]);
  applyFiltersAndRender();

  document.getElementById("search").addEventListener("input", applyFiltersAndRender);
  document.getElementById("genreFilter").addEventListener("change", applyFiltersAndRender);
  document.getElementById("shopFilter").addEventListener("change", applyFiltersAndRender);
  document.getElementById("sortBy").addEventListener("change", applyFiltersAndRender);
  document.getElementById("clearFilters").addEventListener("click", clearAllFilters);
  document.getElementById("randomPick").addEventListener("click", function(){
    if(!ALL_RECORDS.length) return;
    var r = ALL_RECORDS[Math.floor(Math.random() * ALL_RECORDS.length)];
    location.href = "post.html?id=" + encodeURIComponent(r.id);
  });

  /* 試聴ボタン（カード・特集共通）：選んだ盤のプレビューを下部プレイヤーで再生 */
  function resetListenButtons(){
    Array.prototype.forEach.call(document.querySelectorAll("[data-listen]"), function(b){
      b.classList.remove("loading");
      if(b.getAttribute("data-label")) b.textContent = b.getAttribute("data-label");
    });
  }
  window.onPreviewTracksLoaded = resetListenButtons;
  window.onPreviewNotFound = resetListenButtons;
  document.addEventListener("click", function(e){
    var btn = e.target.closest ? e.target.closest("[data-listen]") : null;
    if(!btn) return;
    var rec = ALL_RECORDS.filter(function(x){ return x.id === btn.getAttribute("data-listen"); })[0];
    if(!rec) return;
    btn.setAttribute("data-label", btn.textContent);
    btn.classList.add("loading");
    btn.textContent = "探しています…";
    playRecordPreview(rec, null);
  });
}

renderNav("index.html");
renderFooter();
loadRecords(boot);
