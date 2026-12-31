/* ============================================================
   レコード棚 - おすすめページ（recommend.html）
   recommendations.json のおすすめを、起点になった所蔵盤ごとに
   グルーピングして表示する。各おすすめは画面下の
   Spotify プレーヤー（common.js の openPlayer）でそのまま聴ける。
   ============================================================ */
renderNav("recommend.html");
renderFooter();

var REC_BY_ID = {};

function recCardHtml(rec){
  var lu = listenUrls(rec);
  return (
    '<article class="pc" data-theme="'+escHtml(rec.theme)+'">' +
      '<div>'+coverHtml(rec)+'</div>' +
      '<div class="pc-body">' +
        '<div class="pc-tags"><span class="pill acc">'+escHtml(rec.tag || "おすすめ")+'</span>' +
          (rec.year ? '<span class="pill">'+escHtml(rec.year)+'年</span>' : '') + '</div>' +
        '<h3 class="pc-title">'+escHtml(rec.title)+'</h3>' +
        '<p class="pc-byline">'+escHtml(rec.artist)+'</p>' +
        '<p class="pc-excerpt">'+escHtml(rec.reason)+'</p>' +
        (rec.spotify ? '' : '<p class="listen-note sub">'+escHtml(rec.spotifyNote)+'</p>') +
        '<div class="pc-foot">' +
          listenBtnHtml(rec) +
          '<span style="display:flex;gap:12px;align-items:center">' +
            (rec.spotify ? extLink(lu.spotify, "Spotify", "readmore") + extLink(lu.youtube, "YouTube", "readmore")
                         : extLink(lu.apple, "Apple Music", "readmore")) +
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
  fetch("recommendations.json", {cache: "no-cache"})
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

  bindListenButtons(function(id){ return REC_BY_ID[id]; });
}

bootRecommend();
