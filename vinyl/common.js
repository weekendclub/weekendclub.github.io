/* ============================================================
   レコード棚 - 共通処理（全ページで読み込み）

   ★ サイト名・紹介文・ナビはここの SITE を書き換えれば
      すべてのページに反映されます。
   ============================================================ */
var SITE = {
  name: "レコード棚",
  nameEn: "THE RECORD SHELF",
  tagline: "一枚ずつ、確かめるように。",
  description: "買ったレコードを一枚ずつ、どこで・いくらで手に入れたかまで含めて記録していく音楽ブログ。ロックもジャズも歌謡曲もクラシックも、針を落として、確かめて、言葉にします。",
  nav: [
    {label: "すべての記事", url: "index.html"},
    {label: "おすすめ", url: "recommend.html"},
    {label: "音楽入門", url: "guides.html"},
    {label: "レコード店から探す", url: "shops.html"},
    {label: "About", url: "about.html"}
  ]
};

function escHtml(s){
  return String(s == null ? "" : s)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function yen(n){
  return "¥" + Number(n).toLocaleString("ja-JP");
}
function initial(str){
  var s = String(str || "?").trim();
  return s.charAt(0).toUpperCase();
}
function qs(name){
  return new URLSearchParams(location.search).get(name);
}

/* 細かいジャンル表記を、棚を眺めるための大きな分類にまとめる。
   例：「Classical / 室内楽」「Classical / ピアノ」→「クラシック」 */
function broadGenre(genre){
  var t = genreTheme(genre);
  if(t === "classical") return "クラシック";
  if(t === "jazz") return "ジャズ";
  if(t === "citypop") return "J-POP／シティ・ポップ";
  if(t === "soul") return "ソウル／ファンク";
  if(t === "rock"){
    return String(genre || "").indexOf("J-") === 0 ? "J-ROCK" : "ロック";
  }
  return "その他";
}
var BROAD_GENRES = ["クラシック", "ジャズ", "ロック", "J-ROCK", "J-POP／シティ・ポップ", "ソウル／ファンク", "その他"];

/* ジャンル文字列から見た目のテーマ（アクセントカラー）を判定 */
function genreTheme(genre){
  var g = String(genre || "").toLowerCase();
  if(g.indexOf("jazz") !== -1) return "jazz";
  if(g.indexOf("classical") !== -1 || g.indexOf("室内楽") !== -1 || g.indexOf("クラシック") !== -1) return "classical";
  if(g.indexOf("j-pop") !== -1 || g.indexOf("シティ") !== -1 || g.indexOf("citypop") !== -1) return "citypop";
  if(g.indexOf("soul") !== -1 || g.indexOf("funk") !== -1 || g.indexOf("ソウル") !== -1 || g.indexOf("ファンク") !== -1) return "soul";
  if(g.indexOf("rock") !== -1 || g.indexOf("ロック") !== -1) return "rock";
  return "default";
}

/* records.json を読み込み、各レコードに導出情報（テーマ色など）を付与する */
function loadRecords(cb){
  fetch("records.json", {cache: "no-cache"})   /* 更新した直後でも、古い控えを使わない */
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){
      var list = (d && d.records) || [];
      list.forEach(function(r){ r.theme = genreTheme(r.genre); });
      cb(list);
    })
    .catch(function(){ cb([]); });
}

/* 長い解説文を、読みやすい段落（数文ずつ）に分ける */
function toParagraphs(text){
  var sentences = String(text || "").match(/[^。]*。?/g) || [];
  var paras = [], cur = "";
  sentences.forEach(function(s){
    if(!s) return;
    cur += s;
    if(cur.length > 130){ paras.push(cur); cur = ""; }
  });
  if(cur) paras.push(cur);
  return paras;
}

/* およその読了時間（分）。日本語は1分あたり約450文字で計算 */
function readingMinutes(text){
  return Math.max(1, Math.round(String(text||"").length / 450));
}

/* ジャケット＋盤のビジュアル（全ページ共通で使う） */
function coverHtml(r, extraClass){
  return (
    '<span class="cover '+(extraClass||"")+'" data-theme="'+escHtml(r.theme)+'">' +
      '<span class="disc" aria-hidden="true"><span class="disc-label"><b>'+escHtml(initial(r.artist))+'</b></span></span>' +
      '<span class="sleeve">' +
        '<span class="sl-top">'+escHtml(r.label || r.genre || "LP")+'</span>' +
        '<span class="sl-title">'+escHtml(r.title)+'</span>' +
        '<span class="sl-artist">'+escHtml(r.artist)+'</span>' +
      '</span>' +
    '</span>'
  );
}

function renderNav(activeUrl){
  var here = activeUrl || location.pathname.split("/").pop() || "index.html";
  var links = SITE.nav.map(function(n){
    var act = (n.url === here) ? ' class="active"' : '';
    return '<a href="'+escHtml(n.url)+'"'+act+'>'+escHtml(n.label)+'</a>';
  }).join("");
  var el = document.getElementById("site-nav");
  if(!el) return;
  el.innerHTML =
    '<div class="wrap nav-inner">' +
      '<a class="brand" href="index.html" aria-label="'+escHtml(SITE.name)+' トップへ"><span class="brand-disc" aria-hidden="true"></span>' +
        '<span class="brand-text">'+escHtml(SITE.name)+'<small>'+escHtml(SITE.nameEn)+'</small></span>' +
      '</a>' +
      '<nav class="nav-links" aria-label="サイト内メニュー">'+links+'</nav>' +
    '</div>';
  /* スマホではメニューが横スクロールになるので、いま居るページを見える位置に出す */
  var cur = el.querySelector(".nav-links .active");
  if(cur) cur.parentNode.scrollLeft = cur.offsetLeft - cur.parentNode.offsetLeft - 20;
}

function renderFooter(){
  var el = document.getElementById("site-footer");
  if(!el) return;
  el.innerHTML =
    '<div class="wrap foot-inner">' +
      '<div class="foot-brand">' +
        '<strong>'+escHtml(SITE.name)+'</strong>' +
        '<span>'+escHtml(SITE.tagline)+'</span>' +
      '</div>' +
      '<nav aria-label="フッターメニュー">' + SITE.nav.map(function(n){ return '<a href="'+escHtml(n.url)+'">'+escHtml(n.label)+'</a>'; }).join("") + '<a href="privacy.html">プライバシーポリシー</a><a href="../index.html">weekendclub（ホーム）</a></nav>' +
      '<p class="foot-note">ここに載っているレコードは、すべて実際に店で手に取って買った盤です。</p>' +
      '<a class="to-top" href="#site-nav">↑ ページの先頭へ戻る</a>' +
    '</div>';
}

/* ============================================================
   試聴（Spotify の公式埋め込みプレーヤー）
   - どのアルバムを鳴らすかは records.json / recommendations.json に書く。
     似た名前の別の盤が鳴らないよう、自動検索はしない
       spotify     … アルバムID（open.spotify.com/album/ の後ろの22文字）
       spotifyNote … 版の違いや「何曲目がこの盤か」などの補足（任意）
       spotifyAlt  … true なら、この盤とは別の演奏（参考として置く盤）
       spotifyTall … true なら、記事ページで曲目が見やすい縦長にする
   - 記事ページ：本文の前にプレーヤーを置く（spotifySectionHtml）
   - 一覧・おすすめ：ボタンを押すと、画面の下に出して再生する（openPlayer）
   - 入門・深掘りの名盤：HTML の data-spotify などに書く（ファイルの最後を参照）
   - Spotify にない盤：YouTube と Apple Music の検索リンクを出す
   ============================================================ */
function listenUrls(r){
  var q = encodeURIComponent(((r.artist || "") + " " + (r.title || "")).trim());
  return {
    spotify: r.spotify ? "https://open.spotify.com/album/" + encodeURIComponent(r.spotify)
                       : "https://open.spotify.com/search/" + q,
    youtube: "https://www.youtube.com/results?search_query=" + q,
    apple: "https://music.apple.com/jp/search?term=" + q
  };
}
function extLink(url, label, cls){
  return '<a' + (cls ? ' class="'+cls+'"' : '') + ' href="'+url+'" target="_blank" rel="noopener">'+label+' ↗</a>';
}

/* 試聴ボタン。Spotify にない盤は YouTube の検索リンクにする。
   同じ「試聴」が並ぶので、読み上げ用に盤の名前も付ける */
function listenBtnHtml(r, label){
  if(!r.spotify) return extLink(listenUrls(r).youtube, "YouTubeで探す", "listen-btn");
  var text = r.spotifyAlt ? "試聴（別の演奏）" : (label || "試聴");
  return '<button type="button" class="listen-btn" data-listen="'+escHtml(r.id)+'"' +
    ' aria-label="'+escHtml(r.title).replace(/"/g, "&quot;")+'：'+text+'">▶ ' + text + '</button>';
}

/* 記事ページに置くプレーヤー */
function spotifySectionHtml(r){
  var lu = listenUrls(r);
  var note = r.spotifyNote ? escHtml(r.spotifyNote) + " " : "";
  if(!r.spotify){
    return '<section class="listen" aria-labelledby="listenHead"><h2 class="listen-head" id="listenHead">試聴</h2>' +
      '<p class="listen-note">' + note +
        (note ? "" : extLink(lu.spotify, "Spotifyで探す") + " ・ ") +
        extLink(lu.youtube, "YouTubeで探す") + " ・ " + extLink(lu.apple, "Apple Musicで探す") +
      '</p></section>';
  }
  return '<section class="listen" aria-labelledby="listenHead">' +
    '<h2 class="listen-head" id="listenHead">Spotifyで聴く' + (r.spotifyAlt ? '<small>この盤とは別の演奏</small>' : '') + '</h2>' +
    (note ? '<p class="listen-note">' + note + '</p>' : '') +
    '<iframe class="spotify-frame" title="Spotifyプレーヤー" loading="lazy" height="' + (r.spotifyTall ? 352 : 152) + '"' +
      ' src="https://open.spotify.com/embed/album/' + encodeURIComponent(r.spotify) + '"' +
      ' allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>' +
    '<p class="listen-note sub">Spotifyにログインしていないときなどは、1曲30秒ほどの試聴になります。 ' + extLink(lu.spotify, "Spotifyで開く") + '</p>' +
  '</section>';
}

/* ---------- 画面の下に出すプレーヤー（一覧・おすすめ） ---------- */
var player = {box:null, ctrl:null, rec:null, btn:null, ready:false, timer:null};

function playerPart(cls){ return player.box.querySelector(cls); }

function playerMessage(html){
  playerPart(".player-msg").innerHTML = html;
  /* 補足の行数で高さが変わるので、ページの最後がプレーヤーに隠れないだけの余白を取る */
  document.body.style.paddingBottom = (player.box.offsetHeight + 28) + "px";
}

function playerNote(){
  playerMessage(player.rec.spotifyNote ? escHtml(player.rec.spotifyNote) : "");
}

function resetListenBtn(){
  if(player.btn) player.btn.classList.remove("loading");
  player.btn = null;
}

function playerFailed(){
  clearTimeout(player.timer);
  resetListenBtn();
  playerMessage("Spotifyのプレーヤーを読み込めませんでした。上の「Spotifyで開く」からお聴きください。");
}

function closePlayer(){
  clearTimeout(player.timer);
  resetListenBtn();
  player.ready = false;           /* 閉じたあとに届く再生通知は無視する */
  if(player.ctrl) player.ctrl.pause();
  player.box.hidden = true;
  document.body.style.paddingBottom = "";
}

/* Spotify の iFrame API は、最初に試聴ボタンが押されたときだけ読み込む */
var spotifyApi = null, spotifyApiWaiting = null;
function withSpotifyApi(cb){
  if(spotifyApi){ cb(spotifyApi); return; }
  if(spotifyApiWaiting){ spotifyApiWaiting = cb; return; }
  spotifyApiWaiting = cb;
  window.onSpotifyIframeApiReady = function(api){ spotifyApi = api; spotifyApiWaiting(api); };
  var s = document.createElement("script");
  s.src = "https://open.spotify.com/embed/iframe-api/v1";
  s.async = true;
  s.onerror = function(){ spotifyApiWaiting = null; s.remove(); playerFailed(); };
  document.body.appendChild(s);
}

function createPlayer(){
  var box = document.createElement("section");
  box.className = "player";
  box.hidden = true;
  box.setAttribute("aria-label", "Spotifyプレーヤー");
  box.innerHTML =
    '<div class="player-head">' +
      '<p class="player-title"></p>' +
      extLink("#", "Spotifyで開く", "player-open") +
      '<button type="button" class="player-close" aria-label="プレーヤーを閉じる">×</button>' +
    '</div>' +
    '<p class="player-msg" role="status"></p>' +
    '<div class="player-embed"><div></div></div>';
  box.querySelector(".player-close").addEventListener("click", closePlayer);
  document.body.appendChild(box);
  player.box = box;
}

function onPlayerReady(){
  clearTimeout(player.timer);
  resetListenBtn();
  if(player.box.hidden) return;   /* 読み込み中に閉じられた */
  player.ready = true;
  playerNote();
  player.ctrl.play();
  /* 自動では再生できないブラウザ（iPhone の Safari など）では、押す場所を案内する */
  player.timer = setTimeout(function(){
    playerMessage("プレーヤーの ▶ を押すと再生します。" + (player.rec.spotifyNote ? escHtml(player.rec.spotifyNote) : ""));
  }, 4000);
}

function openPlayer(rec, btn){
  if(!player.box) createPlayer();
  /* 同じ盤のボタンをもう一度押したら、再生と一時停止を切り替える */
  if(player.ready && player.rec === rec && !player.box.hidden){ player.ctrl.togglePlay(); return; }

  clearTimeout(player.timer);
  resetListenBtn();
  player.rec = rec;
  player.btn = btn;
  player.ready = false;
  btn.classList.add("loading");
  playerPart(".player-title").textContent = rec.title + (rec.artist ? " ─ " + rec.artist : "");
  playerPart(".player-open").href = listenUrls(rec).spotify;
  player.box.hidden = false;
  playerMessage("Spotifyのプレーヤーを読み込んでいます…");
  player.timer = setTimeout(playerFailed, 15000);

  var uri = "spotify:album:" + rec.spotify;
  if(player.ctrl){ player.ctrl.loadUri(uri); return; }
  withSpotifyApi(function(api){
    api.createController(playerPart(".player-embed").firstChild, {uri: uri, width: "100%", height: 152}, function(ctrl){
      player.ctrl = ctrl;
      var frame = playerPart("iframe");
      if(frame) frame.title = "Spotifyプレーヤー";
      ctrl.addListener("ready", onPlayerReady);
      ctrl.addListener("playback_update", function(e){
        /* 鳴り始めたら案内を消す。通知は再生中ずっと届くので、最初の1回だけ */
        if(!player.ready || !player.timer || !(e && e.data && e.data.position > 0)) return;
        clearTimeout(player.timer);
        player.timer = null;
        playerNote();
      });
    });
  });
}

/* data-listen="盤のid" のボタンを、下のプレーヤーにつなぐ */
function bindListenButtons(findById){
  document.addEventListener("click", function(e){
    var btn = e.target.closest ? e.target.closest("[data-listen]") : null;
    var rec = btn && findById(btn.getAttribute("data-listen"));
    if(rec) openPlayer(rec, btn);
  });
}

/* 共有ボタン用URL生成 */
function shareUrls(title, url){
  var t = encodeURIComponent(title);
  var u = encodeURIComponent(url);
  return {
    x: "https://twitter.com/intent/tweet?text="+t+"&url="+u,
    line: "https://social-plugins.line.me/lineit/share?url="+u
  };
}

/* 入門・深掘りページの名盤（.pick）に試聴ボタンを付ける。HTML 側に書くのは
     data-spotify … アルバムID（空なら「配信なし」として YouTube の検索リンクにする）
     data-note    … 演奏者や「何曲目か」などの補足（任意）
     data-alt     … 紹介している盤とは別の演奏のときに付ける（任意） */
(function(){
  var picks = Array.prototype.map.call(document.querySelectorAll(".pick[data-spotify]"), function(el, i){
    var rec = {
      id: "pick-" + (i + 1),
      title: el.querySelector("b").textContent.split("→").pop().trim(),   /* 「◯◯の次は → 盤名」の盤名だけ */
      spotify: el.getAttribute("data-spotify"),
      spotifyNote: el.getAttribute("data-note") || "",
      spotifyAlt: el.hasAttribute("data-alt")
    };
    var row = document.createElement("div");
    row.className = "pk-listen";
    row.innerHTML = listenBtnHtml(rec) + (rec.spotifyNote ? '<span>'+escHtml(rec.spotifyNote)+'</span>' : '');
    el.querySelector(".pk-body").appendChild(row);
    return rec;
  });
  if(picks.length) bindListenButtons(function(id){
    return picks.filter(function(x){ return x.id === id; })[0];
  });
})();
