/* ============================================================
   レコード棚 - おすすめページ（recommend.html）
   recommendations.json のおすすめを、起点になった所蔵盤ごとに
   グルーピングして表示する。各おすすめは試聴プレイヤー
   （common.js の playRecordPreview）でそのまま聴ける。
   ============================================================ */
renderNav("recommend.html");
renderFooter();

var REC_BY_ID = {};

function recCardHtml(rec){
  var lu = listenUrls(rec);
  return (
    '<article class="pc" data-theme="'+escHtml(rec.theme)+'">' +
      '<div style="padding:18px 18px 0">'+coverHtml(rec)+'</div>' +
      '<div class="pc-body">' +
        '<div class="pc-tags"><span class="pill acc">'+escHtml(rec.tag || "おすすめ")+'</span>' +
          (rec.year ? '<span class="pill">'+escHtml(rec.year)+'年</span>' : '') + '</div>' +
        '<h3 class="pc-title">'+escHtml(rec.title)+'</h3>' +
        '<p class="pc-byline">'+escHtml(rec.artist)+'</p>' +
        '<p class="pc-excerpt">'+escHtml(rec.reason)+'</p>' +
        '<p class="listen-status" id="st-'+escHtml(rec.id)+'"></p>' +
        '<div class="pc-foot">' +
          '<button type="button" class="listen-btn" data-listen="'+escHtml(rec.id)+'">▶ 試聴</button>' +
          '<span style="display:flex;gap:12px;align-items:center">' +
            '<a class="readmore" href="'+lu.youtube+'" target="_blank" rel="noopener">YouTube</a>' +
            '<a class="readmore" href="'+lu.spotify+'" target="_blank" rel="noopener">Spotify</a>' +
          '</span>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function renderRecommendations(recs, owned){
  var ownedById = {};
  owned.forEach(function(r){ ownedById[r.id] = r; });

  /* 起点の所蔵盤ごとにまとめる（並びは棚の新着順） */
  var groups = [];
  var feed = owned.slice().reverse();
  feed.forEach(function(o){
    var mine = recs.filter(function(x){ return x.forId === o.id; });
    if(mine.length) groups.push({ owned: o, items: mine });
  });
  /* 起点が棚にないおすすめ（将来用）は末尾にまとめる */
  var orphan = recs.filter(function(x){ return !ownedById[x.forId]; });
  if(orphan.length) groups.push({ owned: null, items: orphan });

  var root = document.getElementById("recRoot");
  if(!groups.length){
    root.innerHTML = '<p class="empty">おすすめはまだ準備中です。</p>';
    return;
  }
  root.innerHTML = groups.map(function(g){
    var head = g.owned
      ? '<div class="rec-group-head">' +
          '<h2>『'+escHtml(g.owned.title)+'』が好きなら</h2>' +
          '<a href="post.html?id='+encodeURIComponent(g.owned.id)+'">元の盤の記事 →</a>' +
        '</div>'
      : '<div class="rec-group-head"><h2>その他のおすすめ</h2></div>';
    return '<section class="rec-group">' + head +
      '<div class="grid" style="padding-bottom:8px">' + g.items.map(recCardHtml).join("") + '</div></section>';
  }).join("");
}

function bootRecommend(){
  fetch("recommendations.json")
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){
      var recs = (d && d.recommendations) || [];
      recs.forEach(function(x){
        x.theme = genreTheme(x.genre);
        REC_BY_ID[x.id] = x;
      });
      loadRecords(function(owned){ renderRecommendations(recs, owned); });
    })
    .catch(function(){
      document.getElementById("recRoot").innerHTML =
        '<p class="empty">おすすめの読み込みに失敗しました。</p>';
    });

  /* 試聴ボタン：おすすめ盤も所蔵盤と同じプレイヤーで聴ける */
  function resetBtns(){
    Array.prototype.forEach.call(document.querySelectorAll("[data-listen]"), function(b){
      b.classList.remove("loading");
      if(b.getAttribute("data-label")) b.textContent = b.getAttribute("data-label");
    });
  }
  window.onPreviewTracksLoaded = resetBtns;
  window.onPreviewNotFound = resetBtns;
  document.addEventListener("click", function(e){
    var btn = e.target.closest ? e.target.closest("[data-listen]") : null;
    if(!btn) return;
    var rec = REC_BY_ID[btn.getAttribute("data-listen")];
    if(!rec) return;
    btn.setAttribute("data-label", btn.textContent);
    btn.classList.add("loading");
    btn.textContent = "探しています…";
    playRecordPreview(rec, document.getElementById("st-" + rec.id));
  });
}

bootRecommend();
