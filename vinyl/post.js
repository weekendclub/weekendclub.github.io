/* ============================================================
   レコード棚 - 記事ページ（post.html?id=...）の表示ロジック
   ============================================================ */
renderNav("post.html");
renderFooter();

/* 読み進み具合のバー（スクロールは passive で、描画は rAF にまとめる） */
var ticking = false;
window.addEventListener("scroll", function(){
  if(ticking) return;
  ticking = true;
  requestAnimationFrame(function(){
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    document.getElementById("progress").style.width = p + "%";
    ticking = false;
  });
}, {passive: true});

function relatedCardHtml(r){
  var url = "post.html?id=" + encodeURIComponent(r.id);
  return (
    '<article class="pc" data-theme="'+escHtml(r.theme)+'">' +
      '<a href="'+url+'" aria-label="'+escHtml(r.title)+' の記事を読む">'+coverHtml(r)+'</a>' +
      '<div class="pc-body">' +
        '<h2 class="pc-title"><a href="'+url+'">'+escHtml(r.title)+'</a></h2>' +
        '<p class="pc-byline">'+escHtml(r.artist)+'</p>' +
        '<a class="readmore" href="'+url+'">読む →</a>' +
      '</div>' +
    '</article>'
  );
}

function renderArticle(r, all){
  document.title = r.title + "／" + r.artist + "｜レコード棚";
  var titleEl = document.getElementById("metaTitle");
  if(titleEl) titleEl.textContent = document.title;
  var desc = r.highlight || (r.description || "").slice(0, 90);
  document.getElementById("metaDesc").setAttribute("content", desc);
  document.getElementById("ogTitleTag").setAttribute("content", r.title + "／" + r.artist);
  document.getElementById("ogDescTag").setAttribute("content", desc);
  document.getElementById("crumbTitle").textContent = r.title;

  // canonical / og:url / 構造化データ（記事ごとに動的に設定）
  var canonicalUrl = "https://weekendclub.github.io/vinyl/post.html?id=" + encodeURIComponent(r.id);
  var link = document.createElement("link");
  link.rel = "canonical"; link.href = canonicalUrl;
  document.head.appendChild(link);
  var ogUrl = document.createElement("meta");
  ogUrl.setAttribute("property", "og:url"); ogUrl.setAttribute("content", canonicalUrl);
  document.head.appendChild(ogUrl);
  var ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": r.title + "／" + r.artist,
    "description": desc,
    "inLanguage": "ja",
    "mainEntityOfPage": canonicalUrl,
    "author": {"@type": "Person", "name": "weekendclub"},
    "publisher": {"@type": "Organization", "name": "レコード棚（weekendclub）"},
    "about": {
      "@type": "MusicAlbum",
      "name": r.title,
      "byArtist": {"@type": "MusicGroup", "name": r.artist},
      "datePublished": r.year ? String(r.year) : undefined,
      "genre": r.genre || undefined
    }
  });
  document.head.appendChild(ld);

  var metaBits = [];
  if(r.year) metaBits.push(r.year + "年");
  if(r.label) metaBits.push(r.label);

  var specRows = [
    ["アーティスト", r.artistJa || r.artist],
    ["発売年", r.year ? r.year+"年" : "不明"],
    ["レーベル", r.label || "不明"],
    ["ジャンル", r.genre || "―"],
    ["フォーマット", r.format || "―"],
    ["盤の情報", r.pressing || "特記なし"]
  ].map(function(row){
    return '<dt>'+escHtml(row[0])+'</dt><dd>'+escHtml(row[1])+'</dd>';
  }).join("");

  var purchaseRows =
    '<dt>購入店</dt><dd>'+ (r.shop ? '<a href="shops.html">'+escHtml(r.shop)+'</a>' + (r.shopArea?"（"+escHtml(r.shopArea)+"）":"") : "未記入") +'</dd>' +
    '<dt>購入価格</dt><dd class="price">'+ (typeof r.price === "number" ? yen(r.price) : "未記入") +'</dd>' +
    (r.purchaseDate ? '<dt>購入日</dt><dd>'+escHtml(r.purchaseDate)+'</dd>' : "");

  var noteBox = r.note ? '<div class="note-box">※ '+escHtml(r.note)+'</div>' : "";

  var pageUrl = location.href.split("#")[0];
  var share = shareUrls(r.title + "／" + r.artist, pageUrl);

  var paras = toParagraphs(r.description).map(function(p){
    return '<p>'+escHtml(p)+'</p>';
  }).join("");

  /* 前後の記事（FEED順＝新着順） */
  var feed = all.slice().reverse();
  var idx = feed.indexOf(r);
  var newer = idx > 0 ? feed[idx-1] : null;
  var older = idx < feed.length-1 ? feed[idx+1] : null;
  function pnLink(rec, cls, lbl, arrow){
    if(!rec) return '<a class="'+cls+' ph" aria-hidden="true"></a>';
    return '<a class="'+cls+'" href="post.html?id='+encodeURIComponent(rec.id)+'">' +
      '<span class="lbl">'+lbl+'</span>' +
      '<span class="ttl">'+arrow[0]+escHtml(rec.title)+arrow[1]+'</span></a>';
  }

  /* 関連：同じ細ジャンル → 同じ大分類 → 同じ店、の順に優先し、新しい盤から出す */
  var feedAll = all.slice().reverse();
  var seen = {};
  var related = [];
  function pickRelated(pred){
    feedAll.forEach(function(o){
      if(related.length >= 3 || o.id === r.id || seen[o.id]) return;
      if(pred(o)){ seen[o.id] = 1; related.push(o); }
    });
  }
  pickRelated(function(o){ return o.genre === r.genre; });
  pickRelated(function(o){ return broadGenre(o.genre) === broadGenre(r.genre); });
  pickRelated(function(o){ return r.shop && o.shop === r.shop; });
  pickRelated(function(){ return true; });

  document.getElementById("articleRoot").innerHTML =
    '<article data-theme="'+escHtml(r.theme)+'">' +
      '<div class="art-head">' +
        '<span class="kicker">'+escHtml(r.genre||"Record")+'</span>' +
        '<h1>'+escHtml(r.title)+'</h1>' +
        '<div class="art-byline"><b>'+escHtml(r.artist)+'</b>' +
          (metaBits.length ? '<span class="dot"></span><span>'+escHtml(metaBits.join(" ・ "))+'</span>' : '') +
          '<span class="dot"></span><span>約'+readingMinutes(r.description)+'分で読めます</span>' +
        '</div>' +
        (r.highlight ? '<p class="art-lede">'+escHtml(r.highlight)+'</p>' : '') +
      '</div>' +

      '<div class="turntable"><div class="tt-disc" id="ttDisc"><div class="tt-label">'+escHtml(initial(r.artist))+'</div></div>' +
        '<button type="button" class="tt-toggle" id="ttToggle" aria-pressed="false">⏸ 回転を止める</button>' +
        '<span class="tt-note">33 1/3 RPM ・ Now Playing</span></div>' +

      '<div style="margin:0 0 34px">' +
        '<button type="button" class="btn" id="listenBtn">▶ この盤を試聴する</button>' +
        '<p class="listen-status" id="listenStatus">Apple Music の公式プレビュー（約30秒）で試聴できます。配信で見つかった近いアルバムから自動で探すため、盤そのものの音源とは異なる場合があります。</p>' +
        '<div id="tracklist"></div>' +
      '</div>' +

      '<div class="art-grid">' +
        '<div class="art-body">' +
          '<h2>解説</h2>' + paras +
        '</div>' +
        '<aside class="spec">' +
          '<h3>盤の基本情報</h3>' +
          '<dl>'+specRows+'</dl>' +
          '<hr>' +
          '<h3>購入の記録</h3>' +
          '<dl>'+purchaseRows+'</dl>' +
          noteBox +
          '<div class="share">' +
            '<a href="'+escHtml(share.x)+'" target="_blank" rel="noopener">Xでシェア</a>' +
            '<a href="'+escHtml(share.line)+'" target="_blank" rel="noopener">LINEで送る</a>' +
            '<button type="button" id="copyLink">リンクをコピー</button>' +
          '</div>' +
        '</aside>' +
      '</div>' +

      '<nav class="pn">' +
        pnLink(newer, "prev", "新しい記事", ["← ",""]) +
        pnLink(older, "next", "古い記事", [""," →"]) +
      '</nav>' +

      '<a class="backlink" href="index.html">← レコード棚トップに戻る</a>' +
    '</article>' +

    (related.length ? (
      '<section class="related"><h2>あわせて聴きたい・読みたい</h2><div class="grid">' +
        related.map(relatedCardHtml).join("") +
      '</div></section>'
    ) : "");

  /* リンクコピー */
  var copyBtn = document.getElementById("copyLink");
  if(copyBtn){
    copyBtn.addEventListener("click", function(){
      function done(){
        copyBtn.textContent = "コピーしました ✓";
        copyBtn.classList.add("copied");
        setTimeout(function(){ copyBtn.textContent = "リンクをコピー"; copyBtn.classList.remove("copied"); }, 2200);
      }
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(pageUrl).then(done, done);
      } else { done(); }
    });
  }
  /* 試聴：この盤のプレビューを探して再生し、収録曲リストを出す */
  var listenBtn = document.getElementById("listenBtn");
  var listenStatus = document.getElementById("listenStatus");
  var postTracks = [];
  function fmtDur(ms){
    if(!ms) return "";
    var s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }
  function renderTracklist(tracks){
    var lu = listenUrls(r);
    var rows = tracks.map(function(t, i){
      return '<button type="button" class="tl-row" data-track="'+i+'">' +
        '<span class="tl-no">'+(i + 1)+'</span>' +
        '<span class="tl-name">'+escHtml(t.trackName)+'<small>'+escHtml(t.artistName)+'</small></span>' +
        '<span class="tl-dur">'+fmtDur(t.millis)+'</span>' +
        '<span class="tl-play">▶</span></button>';
    }).join("");
    document.getElementById("tracklist").innerHTML =
      '<div class="tracklist"><h3><span>試聴 ─ '+escHtml(tracks[0].collectionName || r.title)+'</span>' +
      '<a href="'+lu.apple+'" target="_blank" rel="noopener">Apple Musicでアルバムを開く ↗</a></h3>' + rows + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll(".tl-row"), function(row){
      row.addEventListener("click", function(){
        var i = Number(row.getAttribute("data-track"));
        if(playerState.record && playerState.record.id === r.id && playerState.tracks === postTracks){
          playTrackAt(i);
        } else {
          playerState.record = r;
          playerState.tracks = postTracks;
          ensurePlayer();
          document.getElementById("miniPlayer").hidden = false;
          document.body.classList.add("has-player");
          playTrackAt(i);
        }
      });
    });
  }
  window.onPreviewTracksLoaded = function(rec, tracks){
    if(rec.id !== r.id) return;
    postTracks = tracks;
    renderTracklist(tracks);
    listenBtn.textContent = "▶ 試聴中（下のプレイヤーで操作できます）";
  };
  window.onPreviewTrackChange = function(rec, idx){
    if(!rec || rec.id !== r.id) return;
    Array.prototype.forEach.call(document.querySelectorAll(".tl-row"), function(row, i){
      row.classList.toggle("playing", i === idx);
    });
  };
  window.onPreviewNotFound = function(rec){
    if(rec.id !== r.id) return;
    listenBtn.textContent = "▶ この盤を試聴する";
    listenBtn.classList.remove("loading");
  };
  if(listenBtn){
    listenBtn.addEventListener("click", function(){
      listenBtn.classList.add("loading");
      listenBtn.textContent = "試聴を探しています…";
      playRecordPreview(r, listenStatus);
    });
  }

  /* ターンテーブルの回転トグル */
  var ttToggle = document.getElementById("ttToggle");
  var ttDisc = document.getElementById("ttDisc");
  if(ttToggle && ttDisc){
    ttToggle.addEventListener("click", function(){
      var paused = ttDisc.classList.toggle("paused");
      ttToggle.setAttribute("aria-pressed", paused ? "true" : "false");
      ttToggle.textContent = paused ? "▶ 回転させる" : "⏸ 回転を止める";
    });
  }
}

function renderNotFound(){
  document.getElementById("articleRoot").innerHTML =
    '<div style="padding:80px 0;text-align:center;color:var(--ink3)">' +
      '<p style="font-family:var(--serif);font-size:17px">その盤は、棚に見あたりませんでした。</p>' +
      '<a class="backlink" href="index.html">← レコード棚トップに戻る</a>' +
    '</div>';
}

loadRecords(function(list){
  var id = qs("id");
  var record = list.filter(function(r){ return r.id === id; })[0];
  if(record){ renderArticle(record, list); } else { renderNotFound(); }
});
