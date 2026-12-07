/* ============================================================
   レコード棚 - レコード店ディレクトリの表示ロジック
   ============================================================ */
renderNav("shops.html");
renderFooter();

function shopCardHtml(shop, records){
  var withPrice = records.filter(function(r){ return typeof r.price === "number"; });
  var total = withPrice.reduce(function(sum, r){ return sum + r.price; }, 0);
  var avg = withPrice.length ? Math.round(total / withPrice.length) : null;
  var areas = records.map(function(r){ return r.shopArea; }).filter(function(s){ return s; });
  var area = areas.filter(function(s, i){ return areas.indexOf(s) === i; }).join("・");

  var list = records.map(function(r){
    return '<a href="post.html?id='+encodeURIComponent(r.id)+'">' +
      '<span>'+escHtml(r.title)+' — '+escHtml(r.artist)+'</span>' +
      '<span>'+ (typeof r.price === "number" ? yen(r.price) : "―") +'</span>' +
    '</a>';
  }).join("");

  return (
    '<div class="shop-card">' +
      '<h3>📍 '+escHtml(shop)+'</h3>' +
      (area ? '<p style="margin:-8px 0 14px;font-size:12px;color:var(--ink3)">'+escHtml(area)+'</p>' : '') +
      '<div class="shop-stats">' +
        '<div><div class="n">'+records.length+'枚</div><div class="l">ここで買った盤</div></div>' +
        '<div><div class="n">'+ (withPrice.length ? yen(total) : "―") +'</div><div class="l">合計金額</div></div>' +
        '<div><div class="n">'+ (avg != null ? yen(avg) : "―") +'</div><div class="l">1枚あたり平均</div></div>' +
      '</div>' +
      '<ul class="shop-list">'+list+'</ul>' +
    '</div>'
  );
}

loadRecords(function(list){
  var byShop = {};
  list.forEach(function(r){
    var shop = r.shop || "購入先 未記入";
    (byShop[shop] = byShop[shop] || []).push(r);
  });
  var shopNames = Object.keys(byShop).sort(function(a,b){ return byShop[b].length - byShop[a].length; });

  var grid = document.getElementById("shopGrid");
  if(!shopNames.length){
    grid.innerHTML = '<p class="empty">まだレコードが登録されていません。</p>';
    return;
  }
  grid.innerHTML = shopNames.map(function(s){ return shopCardHtml(s, byShop[s]); }).join("");
});
