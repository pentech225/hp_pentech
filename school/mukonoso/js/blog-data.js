/**
 * ブログ記事データの共通モジュール。
 * html/blog/index.html（一覧ページ）と index.html（トップページの新しい記事3件）の両方から読み込む。
 * href / thumbnail は blog フォルダ（school/mukonoso/html/blog/）からの相対パス。
 * blog フォルダ以外で使うときは、呼び出し側で "html/blog/" を前に付ける。
 */
window.BlogData = (function () {
    // 手で作った記事。新しい記事はここに足す（表示のときに日付の新しい順に並ぶ）。
    // category は「お知らせ」「教室の様子」「子育てと学び」の3つ。title は短く、副題は記事の中に書く。
    // 載せる前に、href のファイルが実際にあることを確かめる。
    const STATIC_ARTICLES = [
        { date: '2026.12.25', category: 'お知らせ', title: '学校の「情報」の学びが変わる予定です', href: '26_1225_01.html' },
        { date: '2026.12.18', category: '教室の様子', title: '体験の時間に、笑い声が聞こえると', href: '26_1218_01.html' },
        { date: '2026.11.01', category: '子育てと学び', title: '子どもが伸び続けるのは「ちょうどいい課題」があるとき', href: '26_1101_03.html', thumbnail: 'img/261101_flow/261101_flow-kaidan.png' },
        { date: '2026.11.01', category: '子育てと学び', title: '「やりたくてたまらない」は、育てられる', href: '26_1101_02.html' },
        { date: '2026.11.01', category: '子育てと学び', title: '道具を使いこなすと、見える世界が変わる', href: '26_1101_01.html', thumbnail: 'img/261101_dougu/261101_grok_traveler.jpg' },
        { date: '2026.10.28', category: '子育てと学び', title: '居場所が多い子ほど、自分を好きになれる', href: '26_1028_01.html', thumbnail: 'img/261028_ibasho/261028_wakamonohakusho_ibasho-kazu.png' },
        { date: '2026.02.09', category: '子育てと学び', title: '実学を学んでほしい', href: '26_0209_01.html' },
        { date: '2026.02.05', category: '子育てと学び', title: 'なぜ今、プログラミングなのか？', href: 'why-programming-now.html' }
    ];

    // 編集画面（admin）から足した記事の、前の6分類を3つに読みかえる
    const GROUPS = {
        'お知らせ': 'お知らせ',
        'イベント': 'お知らせ',
        '授業レポート': '教室の様子',
        '教室の様子': '教室の様子',
        'プログラミングのコツ': '子育てと学び',
        '教室長からのメッセージ': '子育てと学び',
        '子育てと学び': '子育てと学び'
    };

    function byDate(a, b) {
        return (b.date || '').replace(/-/g, '.').localeCompare((a.date || '').replace(/-/g, '.'));
    }

    // 手で作った記事だけ（すぐ返る）
    function getStatic() {
        return STATIC_ARTICLES.slice().sort(byDate);
    }

    // 編集画面から足した記事も合わせて返す（通信があるので少し待つ）
    async function getArticles() {
        let apiArticles = [];
        try {
            if (typeof CONFIG !== 'undefined' && CONFIG.BLOG_GOOGLE_APPS_SCRIPT_URL) {
                const response = await fetch(CONFIG.BLOG_GOOGLE_APPS_SCRIPT_URL + '?action=getArticles');
                const data = await response.json();
                if (data.success && data.articles) {
                    apiArticles = data.articles.map(a => ({
                        date: a.date,
                        category: GROUPS[a.category] || 'お知らせ',
                        title: a.title,
                        href: 'article-viewer.html?id=' + encodeURIComponent(a.id),
                        thumbnail: a.thumbnail || ''
                    }));
                }
            }
        } catch (err) {
            console.warn('APIからの記事取得に失敗しました（手で作った記事のみ表示）:', err);
        }
        return apiArticles.concat(STATIC_ARTICLES).sort(byDate);
    }

    // 「写真・題・日付」の1件を作る。base は blog フォルダまでの道（一覧では空）
    function createItem(article, base) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = base + article.href;
        const photo = document.createElement('span');
        if (article.thumbnail) {
            const img = document.createElement('img');
            img.src = /^(https?:|data:)/.test(article.thumbnail) ? article.thumbnail : base + article.thumbnail;
            img.alt = '';
            img.loading = 'lazy';
            photo.appendChild(img);
        }
        const text = document.createElement('span');
        const title = document.createElement('b');
        title.textContent = String(article.title || '').split(/<br\s*\/?>/i)[0];
        const meta = document.createElement('small');
        meta.textContent = article.date + '　' + article.category;
        text.append(title, meta);
        // 写真のない記事は、空きを作らず文字だけにする
        if (article.thumbnail) a.append(photo, text);
        else { a.className = 'no-photo'; a.append(text); }
        li.appendChild(a);
        return li;
    }

    return { getStatic, getArticles, createItem };
})();
