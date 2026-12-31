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
  fetch("records.json")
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
   試聴プレイヤー（Apple の iTunes Search API の公式プレビューを利用）
   - レコードを選ぶと、その盤に一番近いアルバムを探して
     収録曲の約30秒プレビューを画面下のプレイヤーで再生する
   - 見つからない盤は、YouTube / Spotify / Apple Music の
     検索リンクにフォールバックする（listenUrls）
   - 音源そのものは Apple のサーバーから配信される公式プレビューで、
     このサイトには音源ファイルを置かない
   ============================================================ */
function normStr(s){
  return String(s || "").toLowerCase()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/[\s　・:：/／\-—―_.,'"“”‘’()（）\[\]「」『』①-⑩]/g, "");
}
function strSimilarity(a, b){
  a = normStr(a); b = normStr(b);
  if(!a || !b) return 0;
  if(a === b) return 1;
  if(a.indexOf(b) !== -1 || b.indexOf(a) !== -1) return 0.85;
  var hits = 0;
  for(var i = 0; i < a.length - 1; i++){
    if(b.indexOf(a.substr(i, 2)) !== -1) hits++;
  }
  return a.length > 1 ? hits / (a.length - 1) : 0;
}
function listenUrls(r){
  var q = encodeURIComponent((r.artist || "") + " " + (r.title || ""));
  return {
    youtube: "https://www.youtube.com/results?search_query=" + q,
    spotify: "https://open.spotify.com/search/" + q,
    apple: "https://music.apple.com/jp/search?term=" + q
  };
}

var previewCache = {};
function searchPreviews(r, cb){
  if(previewCache[r.id]){ cb(previewCache[r.id]); return; }
  var queries = [];
  var q1 = ((r.artist || "") + " " + (r.title || "")).trim();
  if(q1) queries.push(q1);
  var q2 = ((r.artistJa || "") + " " + (r.title || "")).trim();
  if(q2 && q2 !== q1) queries.push(q2);
  if(r.artist) queries.push(r.artist);
  if(r.artistJa && r.artistJa !== r.artist) queries.push(r.artistJa);

  function tryQuery(i){
    if(i >= queries.length){ previewCache[r.id] = []; cb([]); return; }
    var url = "https://itunes.apple.com/search?media=music&entity=song&country=JP&limit=25&term=" +
      encodeURIComponent(queries[i]);
    /* 応答が12秒以上返らなければ、その検索は諦めて次へ進む（固まらせない） */
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 12000) : null;
    fetch(url, ctrl ? {signal: ctrl.signal} : undefined)
      .then(function(res){ if(timer) clearTimeout(timer); if(!res.ok) throw 0; return res.json(); })
      .then(function(d){
        var tracks = pickAlbumTracks(r, (d && d.results) || []);
        if(tracks.length){ previewCache[r.id] = tracks; cb(tracks); }
        else tryQuery(i + 1);
      })
      .catch(function(){ tryQuery(i + 1); });
  }
  tryQuery(0);
}

/* 検索結果から、その盤に一番近いアルバムの収録曲プレビューをまとめる */
function pickAlbumTracks(r, results){
  var songs = results.filter(function(t){ return t && t.previewUrl && t.collectionId; });
  if(!songs.length) return [];
  var byAlbum = {};
  songs.forEach(function(t){
    (byAlbum[t.collectionId] = byAlbum[t.collectionId] || []).push(t);
  });
  var best = null, bestScore = -1;
  Object.keys(byAlbum).forEach(function(cid){
    var ts = byAlbum[cid];
    var t0 = ts[0];
    var score =
      strSimilarity(t0.collectionName, r.title) * 2 +
      Math.max(strSimilarity(t0.artistName, r.artist), strSimilarity(t0.artistName, r.artistJa)) * 1.5 +
      Math.min(ts.length, 8) / 8 * 0.3;
    if(score > bestScore){ bestScore = score; best = ts; }
  });
  if(!best || bestScore < 0.55) return [];
  return best.slice().sort(function(a, b){
    return (a.discNumber || 1) - (b.discNumber || 1) || (a.trackNumber || 0) - (b.trackNumber || 0);
  }).map(function(t){
    return {
      trackName: t.trackName,
      artistName: t.artistName,
      collectionName: t.collectionName,
      previewUrl: t.previewUrl,
      trackViewUrl: t.trackViewUrl,
      artwork: t.artworkUrl100 ? t.artworkUrl100.replace("100x100bb.jpg", "200x200bb.jpg") : "",
      millis: t.trackTimeMillis || 0
    };
  });
}

/* ---------- 画面下のミニプレイヤー ---------- */
var playerState = { record: null, tracks: [], idx: 0, audio: null };

function ensurePlayer(){
  if(document.getElementById("miniPlayer")) return;
  var wrap = document.createElement("div");
  wrap.id = "miniPlayer";
  wrap.className = "mini-player";
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="mp-disc" id="mpDisc"><span id="mpInitial">♪</span></div>' +
    '<div class="mp-main">' +
      '<div class="mp-title" id="mpTitle">—</div>' +
      '<div class="mp-sub" id="mpSub">—</div>' +
      '<div class="mp-bar" id="mpBar" role="slider" aria-label="再生位置" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span id="mpFill"></span></div>' +
    '</div>' +
    '<div class="mp-btns">' +
      '<button type="button" id="mpPrev" aria-label="前の曲">⏮</button>' +
      '<button type="button" id="mpPlay" class="mp-play" aria-label="再生・一時停止">▶</button>' +
      '<button type="button" id="mpNext" aria-label="次の曲">⏭</button>' +
    '</div>' +
    '<a class="mp-open" id="mpOpen" href="#" target="_blank" rel="noopener">Apple Music ↗</a>' +
    '<button type="button" class="mp-close" id="mpClose" aria-label="プレイヤーを閉じる">×</button>' +
    '<audio id="mpAudio" preload="none"></audio>';
  document.body.appendChild(wrap);

  var audio = wrap.querySelector("#mpAudio");
  playerState.audio = audio;
  audio.addEventListener("timeupdate", function(){
    if(!audio.duration) return;
    var pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById("mpFill").style.width = pct + "%";
    document.getElementById("mpBar").setAttribute("aria-valuenow", Math.round(pct));
  });
  audio.addEventListener("play", function(){
    document.getElementById("mpPlay").textContent = "⏸";
    document.getElementById("mpDisc").classList.add("spinning");
  });
  audio.addEventListener("pause", function(){
    document.getElementById("mpPlay").textContent = "▶";
    document.getElementById("mpDisc").classList.remove("spinning");
  });
  audio.addEventListener("ended", function(){
    if(playerState.idx < playerState.tracks.length - 1) playTrackAt(playerState.idx + 1);
  });
  wrap.querySelector("#mpPlay").addEventListener("click", function(){
    if(audio.paused) audio.play(); else audio.pause();
  });
  wrap.querySelector("#mpPrev").addEventListener("click", function(){
    if(playerState.idx > 0) playTrackAt(playerState.idx - 1);
  });
  wrap.querySelector("#mpNext").addEventListener("click", function(){
    if(playerState.idx < playerState.tracks.length - 1) playTrackAt(playerState.idx + 1);
  });
  wrap.querySelector("#mpClose").addEventListener("click", function(){
    audio.pause();
    wrap.hidden = true;
    document.body.classList.remove("has-player");
  });
  wrap.querySelector("#mpBar").addEventListener("click", function(e){
    if(!audio.duration) return;
    var rect = this.getBoundingClientRect();
    audio.currentTime = audio.duration * ((e.clientX - rect.left) / rect.width);
  });
}

function playTrackAt(idx){
  var st = playerState;
  var t = st.tracks[idx];
  if(!t || !st.audio) return;
  st.idx = idx;
  st.audio.src = t.previewUrl;
  st.audio.play();
  document.getElementById("mpTitle").textContent = t.trackName;
  document.getElementById("mpSub").textContent =
    (st.record ? st.record.title + " ─ " : "") + t.artistName +
    " ・ 試聴プレビュー（約30秒） " + (idx + 1) + " / " + st.tracks.length;
  document.getElementById("mpOpen").href = t.trackViewUrl || "#";
  var disc = document.getElementById("mpDisc");
  if(t.artwork){
    disc.style.backgroundImage = "url(" + t.artwork + ")";
    document.getElementById("mpInitial").style.visibility = "hidden";
  } else {
    disc.style.backgroundImage = "";
    document.getElementById("mpInitial").style.visibility = "";
    document.getElementById("mpInitial").textContent = st.record ? initial(st.record.artist) : "♪";
  }
  if(window.onPreviewTrackChange) window.onPreviewTrackChange(st.record, idx);
}

/* レコードを選んで試聴を開始する。状態表示は statusEl（任意）に書き出す */
function playRecordPreview(r, statusEl){
  try {
    ensurePlayer();
  } catch(e) {
    if(statusEl) statusEl.textContent = "プレイヤーを開けませんでした。ページを再読み込みしてお試しください。";
    if(window.onPreviewNotFound) window.onPreviewNotFound(r);
    return;
  }
  var wrap = document.getElementById("miniPlayer");
  wrap.hidden = false;
  document.body.classList.add("has-player");
  document.getElementById("mpTitle").textContent = "試聴を探しています…";
  document.getElementById("mpSub").textContent = r.title + " ─ " + r.artist;
  if(statusEl) statusEl.textContent = "試聴を探しています…";
  searchPreviews(r, function(tracks){
    if(!tracks.length){
      document.getElementById("mpTitle").textContent = "この盤の試聴は見つかりませんでした";
      var lu = listenUrls(r);
      document.getElementById("mpSub").innerHTML =
        '<a href="'+lu.youtube+'" target="_blank" rel="noopener">YouTubeで探す</a> ・ ' +
        '<a href="'+lu.spotify+'" target="_blank" rel="noopener">Spotifyで探す</a> ・ ' +
        '<a href="'+lu.apple+'" target="_blank" rel="noopener">Apple Musicで探す</a>';
      if(statusEl) statusEl.innerHTML = "公式プレビューは見つかりませんでした。" +
        ' <a href="'+lu.youtube+'" target="_blank" rel="noopener">YouTubeで探す</a> ／ ' +
        '<a href="'+lu.spotify+'" target="_blank" rel="noopener">Spotifyで探す</a>';
      if(window.onPreviewNotFound) window.onPreviewNotFound(r);
      return;
    }
    playerState.record = r;
    playerState.tracks = tracks;
    if(statusEl) statusEl.textContent = "";
    playTrackAt(0);
    if(window.onPreviewTracksLoaded) window.onPreviewTracksLoaded(r, tracks);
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
