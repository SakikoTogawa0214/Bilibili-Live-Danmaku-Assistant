// ==UserScript==
// @name         Bilibili-Live-Danmaku-Assistant (B站直播间弹幕增强脚本)
// @namespace    https://github.com/SakikoTogawa0214/Bilibili-Live-Danmaku-Assistant/tree/main
// @version      1.3.0
// @description  一个轻量、高效、完美融合原生的 B站 直播间弹幕增强 Tampermonkey (油猴) 脚本。
// @author       SakikoTogawa0214
// @match        https://live.bilibili.com/*
// @icon         https://www.bilibili.com/favicon.ico
// @grant        GM_addStyle
// @grant        unsafeWindow
// @license MIT
// ==/UserScript==

(function() {
    'use strict';

    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;

    // ================= 1. 样式注入 =================
    GM_addStyle(`
        /* 聊天栏 +1 和 复制 按钮组样式 */
        .chat-item.danmaku-item { position: relative; }
        .bili-action-group {
            display: none; position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
            flex-direction: column; gap: 4px; z-index: 100;
        }
        .chat-item.danmaku-item:hover .bili-action-group { display: flex; }
        .bili-action-btn {
            background-color: #00D1F1; color: #fff; border: none; border-radius: 4px;
            padding: 2px 6px; font-size: 12px; cursor: pointer; line-height: 1.2;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2); transition: 0.2s; user-select: none;
        }
        .bili-action-btn:hover { background-color: #00b5d1; }
        .btn-copy { background-color: #ff6699; }
        .btn-copy:hover { background-color: #ff4785; }

        /* 独轮车入口按钮样式 */
        #bili-unicycle-entry {
            display: inline-flex; align-items: center; justify-content: center; flex: 0 0 24px;
            width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px;
            cursor: pointer; color: inherit; background: transparent; font-size: 18px;
        }
        #bili-unicycle-entry:hover, #bili-unicycle-entry:focus-visible { background: #00d1f126; }
        /* 保留 B 站原始下标和点击事件，视觉上将装扮包放到充电包之后。 */
        .emoticons-pane .tab-pane-item[data-bili-outfit] { order: 1; }
        .emoticons-pane .tab-pane-item[data-bili-charge] { position: relative; }
        .tab-pane-item[data-bili-charge]::after {
            content: '充'; position: absolute; right: 3px; bottom: 1px; pointer-events: none;
            border-radius: 4px; background: #e64c82; color: white; font: bold 11px/15px sans-serif;
            width: 15px; text-align: center;
        }
        .emoticons-pane .img-pane.bili-charge-pane {
            box-sizing: border-box; max-height: calc(100% - 40px); overflow-y: auto;
        }
        #bili-assistant-notice {
            position: fixed; left: 50%; bottom: 72px; transform: translateX(-50%);
            background: #18191ce6; color: white; padding: 8px 14px; border-radius: 8px;
            z-index: 1000000; font-size: 13px; pointer-events: none;
        }

        /* 独轮车面板样式 */
        .unicycle-panel {
            display: none; position: fixed; width: 280px; box-sizing: content-box;
            background: #fff; border: 1px solid #e3e5e7; border-radius: 8px;
            padding: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.2);
            z-index: 999999; cursor: default;
        }
        .unicycle-panel.show { display: block; }

        /* 设置区样式 */
        .unicycle-settings {
            display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px;
            padding-bottom: 12px; border-bottom: 1px dashed #e3e5e7;
        }
        .uni-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: #18191C; }
        .uni-interval input { width: 40px; padding: 2px; border: 1px solid #e3e5e7; border-radius: 4px; text-align: center; outline: none; }
        .uni-interval input:focus { border-color: #00D1F1; }
        .uni-mode-group label { cursor: pointer; margin-left: 8px; }
        .uni-toggle-label { font-weight: bold; color: #ff6699; cursor: pointer; }
        .uni-antispam-label { font-weight: bold; color: #00D1F1; cursor: pointer; }

        /* 顶部输入区 */
        .unicycle-input-box { display: flex; gap: 6px; margin-bottom: 10px; }
        .unicycle-input {
            flex: 1; border: 1px solid #e3e5e7; border-radius: 4px;
            padding: 4px 8px; font-size: 12px; outline: none; color: #18191C;
        }
        .unicycle-input:focus { border-color: #00D1F1; }
        .unicycle-add-btn {
            background: #00D1F1; color: #fff; border: none; border-radius: 4px;
            padding: 0 10px; font-size: 12px; cursor: pointer; transition: 0.2s;
        }
        .unicycle-add-btn:hover { background: #00b5d1; }

        /* 梗列表区 */
        .unicycle-list { max-height: 150px; overflow-y: auto; padding-right: 4px; }
        .unicycle-list::-webkit-scrollbar { width: 4px; }
        .unicycle-list::-webkit-scrollbar-thumb { background: #c0c4cc; border-radius: 2px; }
        .unicycle-item {
            display: flex; align-items: center; justify-content: space-between;
            padding: 6px 4px; border-bottom: 1px solid #f1f2f3; transition: background-color 0.2s;
        }
        .unicycle-item.running-active {
            background-color: #ffe6ed; border-left: 3px solid #ff6699; padding-left: 5px;
        }
        .unicycle-text {
            flex: 1; font-size: 12px; color: #18191C; white-space: nowrap;
            overflow: hidden; text-overflow: ellipsis; margin-right: 8px;
        }
        .unicycle-action { display: flex; gap: 4px; }
        .unicycle-action button {
            cursor: pointer; border: none; background: #f1f2f3; color: #61666D;
            border-radius: 4px; padding: 3px 8px; font-size: 12px; transition: 0.2s;
        }
        .unicycle-action button:hover { background: #e3e5e7; }
        .unicycle-action .uni-send-btn.running { background: #ff6699; color: #fff; }
        .unicycle-action .uni-send-btn.running:hover { background: #ff4785; }
        .unicycle-action .del-btn:hover { color: #F56C6C; }
    `);

    // ================= 2. 状态管理 =================
    let config = JSON.parse(localStorage.getItem('bili_unicycle_config')) || {
        isAutoOn: false,
        isAntiSpamOn: false,
        mode: 'single',
        interval: 6
    };

    let runTimer = null;
    let runState = null;

    function saveConfig() { localStorage.setItem('bili_unicycle_config', JSON.stringify(config)); }
    function getMemes() { try { return JSON.parse(localStorage.getItem('bili_unicycle_memes')) || []; } catch (e) { return []; } }
    function saveMemes(memes) { localStorage.setItem('bili_unicycle_memes', JSON.stringify(memes)); }

    // ================= 3. 核心发送功能 =================
    function notify(message) {
        document.getElementById('bili-assistant-notice')?.remove();
        const notice = document.createElement('div');
        notice.id = 'bili-assistant-notice';
        notice.setAttribute('role', 'status');
        notice.textContent = message;
        document.body.appendChild(notice);
        setTimeout(() => notice.remove(), 2600);
    }

    function sendDanmaku(text) {
        const controls = document.querySelector('.chat-control-panel') || document;
        const textarea = controls.querySelector('textarea.chat-input') || controls.querySelector('input.chat-input');
        const sendBtn = controls.querySelector('.send-btn-wrapper') ||
            controls.querySelector('.send-btn, .bottom-actions button');
        if (!textarea || !sendBtn) return notify('没有找到弹幕输入栏，请检查是否已登录');
        textarea.value = text;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        setTimeout(() => {
            if (textarea.isConnected && textarea.value === text && sendBtn.isConnected) sendBtn.click();
        }, 50);
    }

    function roomId() {
        const id = page.BilibiliLive?.ROOMID || location.pathname.match(/^\/(?:blanc\/)?(\d+)\/?$/)?.[1];
        return /^[1-9]\d*$/.test(id) ? String(id) : '';
    }

    const CHARGE_TYPE = 4;
    const USER_PANEL = 'https://api.bilibili.com/x/emote/user/panel/web?business=reply';
    const LIVE_PANEL = 'https://api.live.bilibili.com/xlive/web-ucenter/v2/emoticon/GetEmoticons?platform=pc&room_id=';
    // 只在当前页面短暂复用同一次请求。用户表情和房间表情分开缓存。
    const panelCache = new Map();
    async function loadPanel(url) {
        const previous = panelCache.get(url);
        if (previous?.until > Date.now()) return previous.request;
        const request = fetch(url, { credentials: 'include', signal: AbortSignal.timeout(8000) })
            .then(response => response.json())
            .then(({ code, data }) => {
                if (code !== 0 || !Array.isArray(url === USER_PANEL ? data?.packages : data?.data)) {
                    throw new Error('Invalid emote list');
                }
                return data;
            });
        panelCache.set(url, { request, until: Date.now() + 60000 });
        try {
            return await request;
        } catch (error) {
            if (panelCache.get(url)?.request === request) panelCache.delete(url);
            throw error;
        }
    }

    // 动态发布器按账号返回 type 12 的整包权益，不按当前主播筛选。
    // 这里的 flags.unlocked 对可用表情也为 false，不能当作直播接口的 perm。
    async function userChargePacks() {
        const { packages } = await loadPanel(USER_PANEL);
        const packs = [];
        for (const pkg of packages) {
            if (pkg.type !== 12 || !pkg.flags?.added || !Array.isArray(pkg.emote)) continue;
            if (pkg.expire_time > 0 && pkg.expire_time <= Date.now() / 1000) continue;
            const emoticons = [];
            for (const emote of pkg.emote) {
                const match = /^\[UPOWER_(\d+)_(.+)\]$/.exec(emote.text);
                if (!match || (pkg.ref_mid && String(pkg.ref_mid) !== match[1]) || !emote.url) continue;
                const name = emote.meta?.alias || match[2];
                // 仅把当前账号清单中有效的条目转为直播原生大表情，不从聊天内容构造权限。
                emoticons.push({
                    emoticon_unique: 'upower_' + emote.text, emoticon_id: emote.id,
                    emoji: name, descript: name, url: emote.url, identity: 5, perm: 1,
                    width: 162, height: 162, in_player_area: 1, bulge_display: 1,
                    is_dynamic: 0, emoticon_value_type: 1
                });
            }
            if (emoticons.length) packs.push({
                pkg_type: CHARGE_TYPE, pkg_id: pkg.id, pkg_name: pkg.text, current_cover: pkg.url,
                pkg_perm: 1, unlock_identity: 5, emoticons
            });
        }
        return packs;
    }

    async function repeatDanmaku(text, row) {
        // 独立大表情的 data-danmaku 是展示名，data-file-id 才是 B 站发送时使用的标识。
        let id = row?.dataset.fileId;
        if (!row) {
            // 播放器菜单可能只剩表情标识，右侧对应的聊天记录已经滚出列表。
            if (/^\[UPOWER_\d+_.+\]$/.test(text)) id = 'upower_' + text;
            else if (/^(?:upower_\[.+\]|room_\d+_\d+|official_\d+)$/.test(text)) id = text;
        }
        const emote = row?.querySelector('.danmaku-item-right.emoticon');
        if (!id && !emote) {
            if (text) sendDanmaku(text);
            return;
        }
        const room = roomId();
        const src = emote?.querySelector('img')?.src.split('@')[0];
        try {
            const charged = id?.startsWith('upower_[UPOWER_');
            const data = charged ? { data: await userChargePacks() } : await loadPanel(LIVE_PANEL + room);
            if (room !== roomId()) return;
            for (const pkg of data.data) {
                const item = pkg.emoticons?.find(e =>
                    id ? e.emoticon_unique === id : src && e.url?.split('@')[0] === src);
                if (!item) continue;
                if (item.perm !== 1) return notify('当前账号尚未解锁该表情');
                // 小表情和文字混排，使用原生输入框的短码。
                if (pkg.pkg_type === 3) return sendDanmaku(text || item.descript);
                const vm = page.document.querySelector('.chat-control-panel')?.__vue__;
                if (!vm?.sendEmoticons) return notify('未找到直播间的表情发送功能，请刷新页面');
                await vm.sendEmoticons(item, { pkgtype: pkg.pkg_type, fansBrand: data.fans_brand });
                return;
            }
            notify(charged ? '你的动态表情列表中没有这枚可用的充电表情' : '当前直播间的表情包里没有这个表情');
        } catch {
            notify('表情暂时不可用，请稍后重试');
        }
    }

    // 使用原生面板的 Vue 列表，保留原来的图标、切换方式和发送权限检查。
    async function extendEmotePanel(pane, vm) {
        const room = roomId();
        try {
            const charges = await userChargePacks();
            if (!charges.length || !pane.isConnected || room !== roomId()) return;
            const present = new Set(vm.emoticonsList.flatMap(pkg => pkg.emoticons.map(e => e.emoticon_unique)));
            const added = [];
            for (const charge of charges) {
                charge.emoticons = charge.emoticons.filter(item => {
                    if (present.has(item.emoticon_unique)) return false;
                    present.add(item.emoticon_unique);
                    return true;
                });
                if (charge.emoticons.length) added.push(charge);
            }
            if (!added.length) return;
            const first = vm.emoticonsList.length;
            vm.emoticonsList.push(...added);
            await vm.$nextTick();
            const tabs = pane.querySelectorAll('.tab-pane-item');
            const grids = pane.querySelectorAll('.img-pane');
            vm.emoticonsList.forEach((pkg, index) => {
                const tab = tabs[index];
                const grid = grids[index];
                if (!tab || !grid) return;
                // 切换分组时 Vue 会重写整个 class，使用独立属性保留排序和角标。
                if (pkg.pkg_type === 5) tab.dataset.biliOutfit = '';
                if (index < first) return;
                tab.title = pkg.pkg_name;
                tab.setAttribute('aria-label', pkg.pkg_name);
                tab.dataset.biliCharge = '';
                grid.classList.add('bili-charge-pane');
                grid.querySelectorAll('.emoticon-item').forEach((cell, i) => {
                    cell.title = pkg.emoticons[i]?.emoji || '';
                });
            });
        } catch {
            if (pane.isConnected) notify('充电表情加载失败，可重新打开表情面板重试');
        }
    }

    // ================= 4. 独轮车循环控制 =================
    function updateVisualIndicator() {
        const items = document.querySelectorAll('.unicycle-item');
        items.forEach((item, idx) => {
            const btn = item.querySelector('.uni-send-btn');
            if (!runState) {
                item.classList.remove('running-active');
                btn.classList.remove('running');
                btn.innerText = config.isAutoOn ? '启动' : '发送';
            } else {
                if (idx === runState.currentIndex) {
                    item.classList.add('running-active');
                    btn.classList.add('running');
                } else {
                    item.classList.remove('running-active');
                    btn.classList.remove('running');
                }
                btn.innerText = '停止';
            }
        });
    }

    function stopUnicycle() {
        if (runTimer) clearInterval(runTimer);
        runTimer = null;
        runState = null;
        updateVisualIndicator();
    }

    function startUnicycle(index) {
        const memes = getMemes();
        if (!memes.length || index >= memes.length) return;

        stopUnicycle();
        runState = { type: config.mode, currentIndex: index };
        sendDanmaku(memes[runState.currentIndex]);
        updateVisualIndicator();

        const intervalMs = Math.max(1, config.interval) * 1000;
        runTimer = setInterval(() => {
            const currentMemes = getMemes();
            if (!currentMemes.length) { stopUnicycle(); return; }
            if (runState.type === 'list') {
                runState.currentIndex = (runState.currentIndex + 1) % currentMemes.length;
            }
            sendDanmaku(currentMemes[runState.currentIndex]);
            updateVisualIndicator();
        }, intervalMs);
    }

    // ================= 5. 防刷屏模块 =================
    const recentDanmakuCache = new Map();
    const SPAM_WINDOW_MS = 10000;

    function initAntiSpam() {
        const chatItemsContainer = document.querySelector('#chat-history-list .chat-items');
        if (!chatItemsContainer) { setTimeout(initAntiSpam, 1000); return; }

        const observer = new MutationObserver((mutations) => {
            if (!config.isAntiSpamOn) return;
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1 && node.classList.contains('danmaku-item')) {
                        const text = node.getAttribute('data-danmaku');
                        if (text) {
                            const now = Date.now();
                            const lastSeenTime = recentDanmakuCache.get(text);
                            if (lastSeenTime && (now - lastSeenTime < SPAM_WINDOW_MS)) {
                                node.style.display = 'none';
                            } else {
                                recentDanmakuCache.set(text, now);
                            }
                        }
                    }
                });
            });
        });
        observer.observe(chatItemsContainer, { childList: true });
        setInterval(() => {
            const now = Date.now();
            for (let [text, time] of recentDanmakuCache.entries()) {
                if (now - time > SPAM_WINDOW_MS) recentDanmakuCache.delete(text);
            }
        }, SPAM_WINDOW_MS);
    }

    // ================= 6. 独轮车面板 =================
    function renderUnicycleList(listContainer) {
        const memes = getMemes();
        listContainer.innerHTML = '';
        if(memes.length === 0) {
            listContainer.innerHTML = '<div style="font-size:12px; color:#9499A0; text-align:center; padding: 10px 0;">空空如也，快存几个烂梗吧！</div>';
            return;
        }

        memes.forEach((meme, index) => {
            const item = document.createElement('div');
            item.className = 'unicycle-item';

            const textBox = document.createElement('div');
            textBox.className = 'unicycle-text';
            textBox.title = meme;
            textBox.innerText = meme;

            const actionBox = document.createElement('div');
            actionBox.className = 'unicycle-action';

            const sendBtn = document.createElement('button');
            sendBtn.className = 'uni-send-btn';
            sendBtn.onclick = () => {
                if (runState) stopUnicycle();
                else {
                    if (config.isAutoOn) startUnicycle(index);
                    else sendDanmaku(meme);
                }
            };

            const delBtn = document.createElement('button');
            delBtn.className = 'del-btn';
            delBtn.innerText = '✕';
            delBtn.onclick = () => {
                stopUnicycle();
                memes.splice(index, 1);
                saveMemes(memes);
                renderUnicycleList(listContainer);
            };

            actionBox.appendChild(sendBtn);
            actionBox.appendChild(delBtn);
            item.appendChild(textBox);
            item.appendChild(actionBox);
            listContainer.appendChild(item);
        });
        updateVisualIndicator();
    }

    function createUnicycle() {
        const entryWrapper = document.createElement('button');
        entryWrapper.type = 'button';
        entryWrapper.id = 'bili-unicycle-entry';
        entryWrapper.className = 'unicycle-entry';
        entryWrapper.title = '独轮车';
        entryWrapper.setAttribute('aria-label', '独轮车');
        entryWrapper.innerText = '🦼';

        const panel = document.createElement('div');
        panel.id = 'bili-unicycle-panel';
        panel.className = 'unicycle-panel';

        const settingsBox = document.createElement('div');
        settingsBox.className = 'unicycle-settings';
        settingsBox.innerHTML = `
            <div class="uni-row">
                <label class="uni-toggle-label">
                    <input type="checkbox" id="uni-toggle-cb" ${config.isAutoOn ? 'checked' : ''}> 开启独轮车
                </label>
                <div class="uni-mode-group">
                    <label><input type="radio" name="uni-mode" value="single" ${config.mode === 'single' ? 'checked' : ''}> 单条循环</label>
                    <label><input type="radio" name="uni-mode" value="list" ${config.mode === 'list' ? 'checked' : ''}> 列表循环</label>
                </div>
            </div>
            <div class="uni-row" style="margin-top:4px;">
                <span>发送间隔：</span>
                <div class="uni-interval">
                    <input type="number" id="uni-interval-input" min="1" max="999" value="${config.interval}"> 秒
                </div>
            </div>
            <div class="uni-row" style="margin-top:6px; padding-top:6px; border-top:1px solid #f1f2f3;">
                <label class="uni-antispam-label">
                    <input type="checkbox" id="uni-antispam-cb" ${config.isAntiSpamOn ? 'checked' : ''}> 🚫 开启弹幕防刷屏（10s内重复弹幕会被过滤）
                </label>
            </div>
        `;

        const inputBox = document.createElement('div');
        inputBox.className = 'unicycle-input-box';
        const input = document.createElement('input');
        input.className = 'unicycle-input';
        input.placeholder = '输入烂梗... (回车快捷保存)';
        input.maxLength = 40;
        const addBtn = document.createElement('button');
        addBtn.className = 'unicycle-add-btn';
        addBtn.innerText = '存入';

        const listContainer = document.createElement('div');
        listContainer.className = 'unicycle-list';

        inputBox.appendChild(input);
        inputBox.appendChild(addBtn);
        panel.appendChild(settingsBox);
        panel.appendChild(inputBox);
        panel.appendChild(listContainer);
        document.body.appendChild(panel);

        renderUnicycleList(listContainer);

        panel.querySelector('#uni-toggle-cb').onchange = (e) => {
            config.isAutoOn = e.target.checked; saveConfig();
            if (!config.isAutoOn) stopUnicycle();
            updateVisualIndicator();
        };
        panel.querySelector('#uni-antispam-cb').onchange = (e) => {
            config.isAntiSpamOn = e.target.checked; saveConfig();
            if(!config.isAntiSpamOn) recentDanmakuCache.clear();
        };
        panel.querySelectorAll('input[name="uni-mode"]').forEach(radio => {
            radio.onchange = (e) => { config.mode = e.target.value; saveConfig(); };
        });
        panel.querySelector('#uni-interval-input').onchange = (e) => {
            let val = parseInt(e.target.value);
            if (isNaN(val) || val < 1) val = 1;
            e.target.value = val; config.interval = val; saveConfig();
        };

        entryWrapper.onclick = (e) => {
            e.stopPropagation();
            if (panel.classList.contains('show')) {
                panel.classList.remove('show');
            } else {
                const rect = entryWrapper.getBoundingClientRect();
                panel.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
                panel.classList.add('show');
                panel.style.left = Math.max(8, Math.min(rect.right, window.innerWidth - 8) - panel.offsetWidth) + 'px';
                panel.style.right = 'auto';
            }
        };
        panel.addEventListener('click', (e) => { e.stopPropagation(); });
        document.addEventListener('click', (e) => {
            if (!entryWrapper.contains(e.target) && !panel.contains(e.target)) {
                panel.classList.remove('show');
            }
        });

        addBtn.onclick = () => {
            const val = input.value.trim();
            if (!val) return;
            const memes = getMemes();
            if (memes.includes(val)) { input.value = ''; return; }
            memes.unshift(val); saveMemes(memes);
            input.value = ''; renderUnicycleList(listContainer);
        };
        input.onkeypress = (e) => { if (e.key === 'Enter') addBtn.click(); };
        return entryWrapper;
    }

    function initControls() {
        let entry;
        const initialized = new WeakSet();
        function syncControls() {
            if (!entry?.isConnected) {
                const right = document.querySelector('.chat-main-row .icon-right-part, .control-panel-icon-row .icon-right-part');
                if (right) {
                    entry ??= createUnicycle();
                    right.insertBefore(entry, right.querySelector(':scope > .like-btn'));
                }
            }
            const pane = page.document.querySelector('.chat-control-panel .emoticons-pane');
            if (!pane || initialized.has(pane)) return;
            const vm = pane.parentElement.__vue__;
            if (vm?.loading || !Array.isArray(vm?.emoticonsList) || !vm.emoticonsList.length) return;
            initialized.add(pane);
            extendEmotePanel(pane, vm);
        }
        syncControls();
        // 登录或切换布局时 B 站会重建工具栏，表情弹窗也会在每次打开时重新创建。
        new MutationObserver(changes => {
            if (!entry?.isConnected || changes.some(m => m.target.closest?.('.chat-control-panel'))) syncControls();
        }).observe(document.body, { childList: true, subtree: true });
    }

    // ================= 7. 聊天栏悬浮操作组 =================
    function initActionGroup() {
        document.addEventListener('mouseover', (e) => {
            const chatItem = e.target.closest('#chat-history-list .chat-item.danmaku-item');
            if (chatItem && !chatItem.querySelector('.bili-action-group')) {
                const group = document.createElement('div');
                group.className = 'bili-action-group';

                const btnPlus1 = document.createElement('button');
                btnPlus1.className = 'bili-action-btn btn-plus1';
                btnPlus1.innerText = '+1';

                const btnCopy = document.createElement('button');
                btnCopy.className = 'bili-action-btn btn-copy';
                btnCopy.innerText = '复制';

                group.appendChild(btnPlus1);
                group.appendChild(btnCopy);
                chatItem.appendChild(group);
            }
        });

        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('bili-action-btn')) {
                e.stopPropagation(); e.preventDefault();
                const chatItem = e.target.closest('.chat-item.danmaku-item');
                if (chatItem) {
                    const text = chatItem.getAttribute('data-danmaku');
                    if (e.target.classList.contains('btn-plus1')) {
                        repeatDanmaku(text, chatItem);
                    } else if (text && e.target.classList.contains('btn-copy')) {
                        navigator.clipboard.writeText(text).then(() => {
                            const originalText = e.target.innerText;
                            e.target.innerText = '成功!';
                            setTimeout(() => { e.target.innerText = originalText; }, 1000);
                        });
                    }
                }
            }
        }, true);
    }

    // ================= 8. 右键菜单终极防卡死版 =================
    function initPlayerContextMenu() {
        const observer = new MutationObserver(() => {
            const lis = document.querySelectorAll('li');
            for (let i = 0; i < lis.length; i++) {
                const li = lis[i];

                if (li.textContent && li.textContent.trim() === '复制弹幕') {
                    const ul = li.parentElement;
                    if (!ul || ul.querySelector('.ex-context-plus1')) continue;

                    const plus1Li = li.cloneNode(true);
                    plus1Li.className += ' ex-context-plus1';
                    plus1Li.textContent = '🚀 +1 (发送)';
                    plus1Li.style.color = '#00D1F1';
                    plus1Li.style.fontWeight = 'bold';

                    plus1Li.onclick = (e) => {
                        e.stopPropagation();
                        e.preventDefault();

                        // 在点击的瞬间去动态找弹幕文本
                        const topLevelLi = ul.parentElement;
                        const textSpan = topLevelLi ? topLevelLi.querySelector('span') : null;
                        const currentText = textSpan ? textSpan.textContent.trim() : null;

                        if (currentText) {
                            const rows = document.querySelectorAll('#chat-history-list .danmaku-item[data-danmaku]');
                            const row = Array.from(rows).reverse().find(item =>
                                item.dataset.danmaku === currentText || item.dataset.fileId === currentText);
                            repeatDanmaku(currentText, row);
                        }

                        // 调用 B 站原生的“关闭”按钮来清理框架状态
                        const allLis = document.querySelectorAll('li');
                        for (let j = 0; j < allLis.length; j++) {
                            if (allLis[j].textContent && allLis[j].textContent.trim() === '关闭') {
                                allLis[j].click(); // 模拟点击原生关闭
                                break;
                            }
                        }
                    };

                    ul.insertBefore(plus1Li, li.nextSibling);
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    // ================= 启动 =================
    initActionGroup();
    initControls();
    initAntiSpam();
    initPlayerContextMenu();

})();
