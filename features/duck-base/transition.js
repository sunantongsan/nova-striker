(() => {
  const patchVersion = Number(document.getElementById('home-ui').dataset.contentVersion);
  if (Number.isSafeInteger(patchVersion) && patchVersion > 0) {
    try {
      const key = 'duck.base.lastShownPatch';
      if (localStorage.getItem(key) !== String(patchVersion)) {
        toast(duckText('อัปเดตแพตช์ฐาน ') + patchVersion + duckText(' แล้ว'));
        localStorage.setItem(key, String(patchVersion));
      }
    } catch (_) {}
  }
  let opener;
  let queuedService;
  let googleLink = null;
  function openService(button, entry, rewards) {
    if (dailyRequest) { dailyAction=()=>openService(button,entry,rewards); return; }
    if (window.duckViewingPanel) return;
    if (navigator.onLine === false && (entry === 'shop' || entry === 'checkin')) {
      toast(entry === 'shop' ? duckText('ต่ออินเทอร์เน็ตเพื่อเปิดร้านค้า') : duckText('ต่ออินเทอร์เน็ตเพื่อเช็กอิน')); return;
    }
    if (entry === 'checkin' && baseOwner === 'guest') {
      startGoogleLink(button);
      return;
    }
    if (entry === 'wallet' && !rewards) { openWallet(); return; }
    if (paymentOpen) { queuedService = {button, entry}; return; }
    if (entry === 'wallet' && navigator.onLine !== false && D.duckPurchase) { openPurchase(); return; }
    opener = button;
    if (!writeSave()) { toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    if (baseOwner === 'guest') localStorage.setItem('duck.linkingGuest','1');
    DuckHost.openPlayerPanel(entry);
  }
  document.getElementById('duck-language-shortcut').onclick = function () {
    openSheet(duckText('ภาษา'), body => duckLanguageMenu(body, writeSave));
  };
  document.querySelectorAll('[data-home-service]').forEach(button => {
    button.onclick = () => openService(button, button.dataset.homeService);
  });
  window.duckPlayerSettings = function (body) {
    const group = document.getElementById('duck-player-actions').content.cloneNode(true);
    group.querySelectorAll('[data-service]').forEach(button => {
      button.onclick = () => openService(button, button.dataset.service);
    });
    if (baseOwner === 'guest') addLinkButton(group);
    body.prepend(group);
  };

  const walletButton = document.getElementById('duck-wallet-shortcut');
  const baseOwner = SAVE_KEY.slice('duckwar.save.v1.'.length);
  let accountBalance = null;
  let confirmedBalance = null;
  let visibleTotal;
  let paymentOpen = false;
  let paymentTimer;
  let sentPurchase;
  let budgetRequest;
  let linkRequest;
  let waitingPurchase = false;
  let dailyRequest = null, dailyAction = null;
  let syncTimer;
  // Confirm the signed-in wallet once per launch, including players whose bonus was already granted.
  let walletChecked = false;
  let linkRetryTimer;
  let retryDelay = 1200;
  function scheduleLink(delay = retryDelay) {
    if (baseOwner === 'guest' || walletChecked || linkRetryTimer || navigator.onLine === false || document.hidden) return;
    linkRetryTimer = setTimeout(() => {
      linkRetryTimer = null;
      openPurchase();
    }, delay);
  }
  function walletOwner() { return JSON.parse(NovaCloud.accountInfo()).id || ''; }
  // May be negative: an instant spend the account later declined is owed back from future DUCK.
  function baseCoins() { return Math.floor(D.res.coin || 0); }
  function reserveLeft() {
    const b = D.duckBudget;
    return b && b.mode !== 'reserve' ? b.amount - b.spent : 0;
  }
  function availableOnDevice() {
    return Math.max(0, baseCoins() + (D.duckBudget && D.duckBudget.mode === 'active' ? reserveLeft() : 0));
  }
  function openWallet() {
    openSheet(duckText('กระเป๋าเพชร'), body => {
      const total = window.duckAvailable(), b = D.duckBudget;
      body.appendChild(h('b','', (total === null ? duckText('ใช้ในฐานออฟไลน์ได้ ') + localSpendable().toLocaleString() : duckText('ยอดรวมล่าสุด ') + total.toLocaleString()) + duckText(' เพชร')));
      if (baseOwner !== 'guest' && accountBalance !== null) {
        body.append(h('p','',duckText('บัญชี') + ' ' + accountBalance.toLocaleString() + ' · ' +
          duckText('ในฐาน') + ' ' + (baseCoins() + reserveLeft()).toLocaleString()));
      }
      if (baseOwner === 'guest') addLinkButton(body);
      else if (b && b.mode === 'active') {
        const release = h('button','btn',duckText('คืนวงเงินที่เหลือเข้าบัญชี'));
        release.onclick = returnBudget; body.append(release);
      } else if (D.duckPurchase || b) {
        const retry = h('button','btn',duckText('ตรวจรายการเดิม'));
        retry.onclick = openPurchase; body.append(retry);
      }
      if (baseOwner !== 'guest' && navigator.onLine !== false) {
        const rewards = h('button','btn',duckText('กระเป๋าบัญชีและรางวัลการบุก'));
        rewards.onclick = () => openService(rewards,'wallet',true); body.append(rewards);
      }
    });
  }
  const nameForm = $('base-name-form');
  const nameButton = nameForm.querySelector('[type="submit"]');
  const hint = $('base-name-hint');
  const choiceText = {
  "th": [
    "เล่นแบบผู้เยี่ยมชม",
    "เชื่อมบัญชีครั้งแรก รับสูงสุด {n} เพชร",
    "ติดตั้งผ่านลิงก์นี้แล้วเชื่อมบัญชีเพื่อรับโบนัสอัตโนมัติในรุ่น 69 ขึ้นไป"
  ],
  "en": [
    "Play as guest",
    "Link for the first time for up to {n} diamonds",
    "Install from this link and sign in for an automatic bonus on version 69 or later."
  ],
  "id": [
    "Main sebagai tamu",
    "Tautkan akun pertama kali, dapatkan hingga {n} berlian",
    "Instal dari tautan ini dan masuk untuk bonus otomatis mulai versi 69."
  ],
  "es-419": [
    "Jugar como invitado",
    "Vincula por primera vez y recibe hasta {n} diamantes",
    "Instala desde este enlace e inicia sesión para recibir el bono automático desde la versión 69."
  ],
  "pt-BR": [
    "Jogar como visitante",
    "Vincule pela primeira vez e ganhe até {n} diamantes",
    "Instale pelo link e entre para receber o bônus automático a partir da versão 69."
  ],
  "hi": [
    "अतिथि के रूप में खेलें",
    "पहली बार खाता जोड़ें और {n} तक हीरे पाएँ",
    "इस लिंक से इंस्टॉल करके लॉग इन करें। संस्करण 69 से बोनस अपने आप मिलेगा।"
  ],
  "zh-Hans": [
    "游客试玩",
    "首次绑定账号，最多可领 {n} 钻石",
    "通过此链接安装并登录，69 版起自动领取奖励。"
  ],
  "zh-Hant": [
    "訪客遊玩",
    "首次綁定帳號，最多可領 {n} 鑽石",
    "透過此連結安裝並登入，69 版起自動領取獎勵。"
  ],
  "ja": [
    "ゲストで遊ぶ",
    "初回のアカウント連携で最大{n}ダイヤ獲得",
    "このリンクからインストールしてログインすると、バージョン69以降で特典を自動受取。"
  ],
  "ar": [
    "اللعب كضيف",
    "اربط حسابك لأول مرة واحصل على ما يصل إلى {n} ماسة",
    "ثبّت اللعبة عبر هذا الرابط وسجّل الدخول للحصول على المكافأة تلقائيًا بدءًا من الإصدار 69."
  ]
};
  const choice = i => (choiceText[document.documentElement.lang] || choiceText.en)[i];
  const guestButton = h('button','btn',choice(0));
  guestButton.type='submit'; guestButton.id='duck-guest';
  nameForm.append(guestButton);
  let playAsGuest;
  nameForm.addEventListener('submit', event => {
    playAsGuest = event.submitter === guestButton || navigator.onLine === false;
  },true);
  function updateNameAction() {
    const guest = baseOwner === 'guest' && navigator.onLine !== false;
    guestButton.hidden = !guest;
    nameButton.textContent = guest ? duckText('เชื่อมด้วย Google') : duckText('ยืนยันชื่อฐาน');
    hint.hidden = false;
    const maxGift = Date.now() < Date.parse('2027-02-01T00:00:00+07:00') ? '3,027' : '1,000';
    hint.textContent = baseOwner === 'guest' ? '💎 ' + choice(1).replace('{n}',maxGift)
      : duckText('ใช้ชื่อนี้หรือแก้ไขได้');
  }
  updateNameAction();
  $('base-naming').addEventListener('toggle',updateNameAction);
  window.addEventListener('pageshow',updateNameAction);
  window.addEventListener('online',updateNameAction);
  window.addEventListener('offline',updateNameAction);
  function offerLink() {
    if (baseOwner !== 'guest' || !D.name || document.querySelector('.duck-link-offer')) return;
    const card = h('aside','duck-link-offer');
    addLinkButton(card);
    const dismiss = h('button','btn','✕'); dismiss.setAttribute('aria-label',duckText('ปิด'));
    dismiss.onclick = () => { D.linkOfferSeen = true; writeSave(); card.remove(); };
    card.append(dismiss); $('home-ui').append(card);
  }
  function linkLater() {
    offerLink();
    toast(duckText(D.name ? 'บันทึกชื่อแล้ว เชื่อม Google เมื่อพร้อม' : 'ลองอีกครั้ง'), true);
  }
  function startGoogleLink(button) {
    if (googleLink || window.duckViewingPanel || paymentOpen) return;
    if (navigator.onLine === false || !window.DuckHost) {
      linkLater(); return;
    }
    if (!writeSave()) { offerLink(); toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    try { localStorage.setItem('duck.linkingGuest','1'); }
    catch (_) { offerLink(); toast(duckText('พื้นที่บันทึกไม่พอ')); return; }
    const attempt = googleLink = {started:false};
    opener = button;
    try { DuckHost.openPlayerPanel('account'); }
    catch (_) { googleLink = null; localStorage.removeItem('duck.linkingGuest'); linkLater(); return; }
    // If the host ignored a request during startup, unlock retry without interrupting Google.
    setTimeout(() => {
      if (googleLink !== attempt || attempt.started) return;
      if (window.duckViewingPanel) { DuckHost.backToDucks(); return; }
      googleLink = null; localStorage.removeItem('duck.linkingGuest'); linkLater();
    }, 10000);
  }
  // Returning from the browser without an OAuth reply must leave a visible way back.
  function settleGoogleReturn(attempt) {
    if (!attempt || attempt !== googleLink || !attempt.started || document.hidden) return;
    if (walletOwner()) { DuckHost.backToDucks(); return; }
    status.textContent = duckText('เชื่อมด้วย Google') + '…';
    clearTimeout(attempt.returnTimer);
    attempt.returnTimer = setTimeout(() => {
      if (attempt !== googleLink || document.hidden) return;
      // Closing checks the account again and offers retry if still a guest.
      DuckHost.backToDucks();
    }, 45000);
  }
  document.addEventListener('visibilitychange', () => {
    if (!googleLink || !googleLink.started) return;
    if (document.hidden) { clearTimeout(googleLink.returnTimer); googleLink.away = true; }
    else if (googleLink.away) settleGoogleReturn(googleLink);
  });
  const googleEvents = {novaCloudEvent(event, message) {
    if (event === 'signed_in') DuckHost.backToDucks();
    else if (event === 'status' && message && message.message) {
      toast(message.message, true);
      DuckHost.backToDucks();
    }
  }};
  function addLinkButton(body) {
    const link = h('button','btn green',duckText('เชื่อมด้วย Google')); link.type = 'button';
    link.onclick = () => {
      startGoogleLink(link);
    };
    body.append(link);
  }
  function returnBudget() {
    if (D.duckPurchase || paymentOpen || navigator.onLine === false) { toast(duckText('รอให้รายการเดิมเสร็จแล้วลองอีกครั้ง')); return; }
    const before = D.duckBudget;
    if (!before || before.mode !== 'active') return;
    D.duckBudget = {...before, mode:'return'};
    if (!writeSave()) { D.duckBudget = before; toast(duckText('พื้นที่ไม่พอบันทึกรายการ')); return; }
    openWallet(); openPurchase();
  }
  function syncLater() {
    if (syncTimer || navigator.onLine === false) return;
    syncTimer = setTimeout(() => { syncTimer = null; openPurchase(); }, 5000);
  }
  // The caller debits D.res.coin and saves the action, its effects and this
  // cumulative spend together in the same base save, before deferred settlement.
  function useOnDevice(price) {
    const needed = Math.max(0,price - Math.max(0,baseCoins())) + Math.max(0,-baseCoins());
    if (needed) {
      D.duckBudget.spent += needed; D.res.coin = baseCoins() + needed;
      syncLater();
    }
    return true;
  }
  function localSpendable() {
    const p = D.duckPurchase;
    return Math.max(0, availableOnDevice() - (p && !p.applied ? p.price - p.amount : 0));
  }
  window.duckAvailable = function () {
    if (baseOwner === 'guest') return baseCoins();
    return accountBalance === null ? null : accountBalance + baseCoins() + reserveLeft();
  };
  window.duckRefreshTotal = function () {
    const amount = window.duckAvailable();
    const value = amount === null ? duckText('กระเป๋า') : amount.toLocaleString('en-US');
    const counter = walletButton.querySelector('b');
    const pending = (D.diamondNotices || []).reduce((sum,notice) => sum+notice.amount, diamondsInFlight);
    if (amount !== null && pending > 0) {
      const beforeArrival = Math.max(0,amount-pending).toLocaleString('en-US');
      counter.classList.add('arrival-counter');
      if (counter.dataset.arrivalCount !== beforeArrival) counter.dataset.arrivalCount = beforeArrival;
    } else if (counter.hasAttribute('data-arrival-count')) counter.removeAttribute('data-arrival-count');
    if (value === visibleTotal) return;
    visibleTotal = value;
    counter.textContent = value;
    walletButton.setAttribute('aria-label', duckText('กระเป๋าเพชร ') + value);
  };
  function restoreWalletLabel() {
    accountBalance = null;
    try {
      if (baseOwner !== 'guest' && baseOwner === walletOwner()) {
        const cached = JSON.parse(localStorage.getItem('duck.wallet.balance.' + baseOwner));
        if (Number.isSafeInteger(cached) && cached >= 0) confirmedBalance = accountBalance = cached;
      }
    } catch (_) {}
    window.duckRefreshTotal();
  }
  window.duckWalletConfirmed = function (owner, amount, announceIncrease) {
    if (owner !== baseOwner || owner !== walletOwner() || !Number.isSafeInteger(amount) || amount < 0) return;
    const increase = newWalletIncome(amount);
    storeBalance(amount);
    if (announceIncrease && increase > 0) window.duckAccountGain(increase);
  };
  function newWalletIncome(amount) {
    // An opening balance is never a prize. Spends and device-budget transfers reconcile separately.
    if (confirmedBalance === null || D.duckPurchase || D.duckBudget && D.duckBudget.mode !== 'active' ||
        sessionStorage.getItem('duck.justSignedIn') === baseOwner) return 0;
    return Math.max(0, amount - confirmedBalance);
  }
  function storeBalance(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return;
    confirmedBalance = accountBalance = amount;
    try { localStorage.setItem('duck.wallet.balance.' + baseOwner, JSON.stringify(amount)); } catch (_) {}
    window.duckRefreshTotal();
  }
  restoreWalletLabel();
  if (baseOwner === 'guest') {
    window.duckLinkNamedBase = () => {
      if (playAsGuest) {
        D.linkOfferSeen = true; writeSave(); return;
      }
      startGoogleLink(gear);
    };
    if (D.name && !D.linkOfferSeen) {
      if (D.tut === 'done') offerLink();
      else window.addEventListener('duck-tutorial-finished',offerLink,{once:true});
    }
  }
  const justLinked = baseOwner !== 'guest' && sessionStorage.getItem('duck.justSignedIn') === baseOwner;
  const noticeDeadline = Date.now() + 6000;
  window.duckAwaitingLink = () => !!googleLink ||
    (justLinked && !walletChecked && navigator.onLine !== false && Date.now() < noticeDeadline);
  // Earned and previously held DUCK are spent first. Only the unpaid part is debited
  // from the account. Client-provided rewards can never mint paid wallet currency.
  function openPurchase() {
    if (navigator.onLine === false || window.duckViewingPanel || document.hidden || googleLink || referral || raidAd) return;
    if (paymentOpen) { if ((budgetRequest || dailyRequest) && D.duckPurchase) waitingPurchase = true; return; }
    const b = D.duckBudget;
    if (!D.duckPurchase && (!b || (b.mode === 'active' && b.spent === b.acked))) {
      if (baseOwner === 'guest' || walletChecked) return;
      if (walletOwner() !== baseOwner) return;
      linkRequest = 'duck-link-' + newId();
    }
    budgetRequest = null;
    if (!D.duckPurchase && !linkRequest) {
      if (!writeSave()) return;
      budgetRequest = {id:b.id,op:b.mode === 'active' ? 'sync' : b.mode,spent:b.spent,amount:b.amount,nonce:newId()};
    }
    paymentOpen = true;
    sentPurchase = null;
    // Also recover if Android was not ready to route callbacks after a restart.
    paymentTimer = setTimeout(() => {
      if (linkRequest) {
        retryDelay = Math.min(60000, retryDelay * 2);
        // Native can ignore an open request until its page-finished callback. Recover even if no panel opened.
        const expired = linkRequest;
        DuckHost.backToDucks();
        setTimeout(() => {
          if (linkRequest === expired) { linkRequest = null; paymentOpen = false; }
          scheduleLink();
        }, 300);
        return;
      }
      paymentOpen = false;
      const quiet = budgetRequest ? budgetRequest.op === 'sync' : D.duckPurchase && D.duckPurchase.applied;
      if (!quiet) toast(duckText('ยังติดต่อกระเป๋าไม่ได้ แตะ เพชร เพื่อลองอีกครั้ง'));
      else syncLater();
      DuckHost.backToDucks();
    }, 12000);
    DuckHost.openPlayerPanel('wallet');
  }
  // Called while the DUCK confirm card is up: finish an earlier background settlement now,
  // so the confirmed spend does not have to wait for it.
  window.duckPrepareSpend = function () {
    if (D.duckPurchase && D.duckPurchase.applied && navigator.onLine !== false) openPurchase();
  };
  window.duckFundAction = function (purpose, price, target) {
    const pending = D.duckPurchase;
    if (pending) {
      // Keep only the local contribution to the unfinished purchase reserved.
      // A different action can use newly earned coins without retrying the wallet.
      const sameTarget = purpose === pending.purpose && ((purpose === 'training' && target.gym === pending.target.gym && target.key === pending.target.key && target.id === pending.target.id && target.armyThrough === pending.target.armyThrough) ||
        (purpose === 'hero' && target.key === pending.target.key) ||
        (purpose === 'fill' && target.resource === pending.target.resource) ||
        (purpose === 'building' && target.gear === pending.target.gear && target.slot === pending.target.slot && target.id === pending.target.id && target.craft === pending.target.craft && target.map === pending.target.map && target.builderSlot === pending.target.builderSlot && target.x === pending.target.x && target.y === pending.target.y));
      if (!sameTarget && price <= localSpendable()) return useOnDevice(price);
      if (pending.applied) { toast(duckText('กำลังยืนยันรายการก่อนหน้า ลองอีกครั้งในอีกครู่')); openPurchase(); return false; }
      if (navigator.onLine === false) toast(duckText('มีรายการเดิมรออินเทอร์เน็ต เล่นฐานต่อได้'));
      else openPurchase();
      return false;
    }
    if (price <= availableOnDevice()) return useOnDevice(price);
    if (baseOwner === 'guest') return true;
    if (D.duckBudget && D.duckBudget.mode !== 'active') { openPurchase(); toast(duckText('วงเงินกำลังรอยืนยัน')); return false; }
    if (navigator.onLine === false) {
      toast(duckText('ในเครื่องมี ') + localSpendable().toLocaleString('en-US') + duckText(' เพชร · ต่อเน็ตเพื่อใช้ยอดจากบัญชี'));
      return false;
    }
    // The RPC compares this base owner to auth.uid(). Account reads here would
    // synchronously decrypt Android Keystore data on the input path.
    const id = newId(), fromAccount = price - availableOnDevice();
    if (accountBalance !== null && fromAccount <= accountBalance) {
      // Instant, Clash-style: the last confirmed balance covers it, so the action happens
      // now and the account is debited in the background with the same receipt ID.
      // The credited DUCK and the receipt are saved together; if the account declines,
      // the amount is owed back from DUCK earned later.
      const before = D.res.coin;
      D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:fromAccount, applied:true};
      const budgetBefore = D.duckBudget && {...D.duckBudget};
      useOnDevice(price - fromAccount);   // earned DUCK and any device allowance go first
      D.res.coin += fromAccount;
      if (!writeSave()) { delete D.duckPurchase; D.res.coin = before; if (budgetBefore) D.duckBudget = budgetBefore; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก เพชร')); return false; }
      accountBalance -= fromAccount; window.duckRefreshTotal();
      setTimeout(openPurchase, 0);
      return true;
    }
    toast(duckText('กำลังใช้ ') + price.toLocaleString('en-US') + duckText(' เพชร…'));
    D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:price-availableOnDevice()};
    if (!writeSave()) { delete D.duckPurchase; toast(duckText('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก เพชร')); return false; }
    openPurchase();
    return false;
  };
  function newId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  function useFundedAction(p) {
    const target = p.target;
    if (p.purpose !== 'building' && target.until && coinsFor(target.until-now()) > p.price) return;
    if (p.purpose === 'fill' && fillCoins(target.resource) <= p.price && fillMissing(target.resource)) {
      fillWithCoins(target.resource);
    } else if (p.purpose === 'building' && target.builderSlot != null) {
      if (BUILDER_PRICES[target.builderSlot] === p.price) {
        var hasPlot = target.x !== undefined || target.y !== undefined;
        var barn = hireBuilder(target.builderSlot,hasPlot ? target : null);
        if (hasPlot && barn && placing && placing.k==='workshop' && placing.x===target.x && placing.y===target.y) {
          cancelPlace(); selectBuilding(barn);
        }
      }
    } else if (p.purpose === 'building' && target.gear != null) {
      if (buyPart(target.gear,target.slot,p.price)) workMenu(D.buildings.find(b=>b.k===target.gear));
    } else if (p.purpose === 'building' && target.map != null) {
      if (FIELDS[target.map] && p.price === FIELDS[target.map].gems) buyField(target.map);
    } else if (p.purpose === 'building') {
      const b = D.buildings.find(b => b.id === target.id);
      if (target.craft) { if (b && b.craft && b.craft.until === target.until && rushCraft(b, p.price) && sheetOpen()) armsMenu(b); }
      else if (b && b.up && b.up.until === target.until && b.up.until > now()) finishNow(b, p.price);
    } else if (p.purpose === 'training' && target.gym !== undefined) {
      const job = fitnessJob(target.key);
      if (job && job.gym === target.gym && job.rank === target.rank && job.until === target.until) finishFitnessNow(job);
    } else if (p.purpose === 'training' && Number.isSafeInteger(target.armyThrough)) {
      finishArmyTraining(target.armyThrough, p.price);
    } else if (p.purpose === 'training' && target.id != null) {
      const job = activeRecruit(target.key);
      if (job && job.id === target.id && job.until === target.until) finishTraining(job);
    } else if (p.purpose === 'hero' && D.heroRest && D.heroRest[target.key] === target.until && target.until > now()) {
      heroWake(target.key);
    }
  }
  function receivePayment(event, message) {
    const p = D.duckPurchase;
    if (!paymentOpen || !p || !message || message.request_id !== p.id || p.owner !== baseOwner) return;
    clearTimeout(paymentTimer);
    const result = message.data, receipt = result && result.duck_spend;
    if (event !== 'war' || !receipt || result.owner !== p.owner || receipt.id !== p.id ||
        receipt.purpose !== p.purpose || receipt.amount !== p.amount || typeof receipt.paid !== 'boolean' ||
        !Number.isSafeInteger(result.test_gems) || result.test_gems < 0) {
      if (p.applied) { syncLater(); DuckHost.backToDucks(); return; }
      toast(duckText('ข้อมูลยังมาไม่ครบ แตะ เพชร เพื่อลองอีกครั้ง'));
      DuckHost.backToDucks();
      return;
    }
    const before = D.res.coin;
    if (p.applied) { if (!receipt.paid) D.res.coin -= p.amount; }   // already credited and used; a decline is owed back
    else if (receipt.paid) D.res.coin = baseCoins() + p.amount;
    delete D.duckPurchase;
    // Persist the receipt and its value together BEFORE applying the local action. If
    // the app closes here the player still owns the full value and can spend it again.
    if (!writeSave()) {
      D.res.coin = before; D.duckPurchase = p;
      toast(duckText('พื้นที่บันทึกไม่พอ เคลียร์พื้นที่แล้วแตะ เพชร อีกครั้ง'));
      DuckHost.backToDucks();
      return;
    }
    storeBalance(result.test_gems);
    if (p.applied) {
      if (!receipt.paid) toast(duckText('เพชร ในบัญชีไม่พอ หัก ') + p.amount.toLocaleString('en-US') + duckText(' เพชร จากรายได้ถัดไป'));
      if (screen === 'home') hud();
      DuckHost.backToDucks();
      return;
    }
    if (!receipt.paid) toast(duckText('เพชรไม่พอ'));
    else if (screen === 'home') useFundedAction(p);
    else toast(duckText('ยอด เพชร พร้อมใช้เมื่อกลับฐาน'));
    if (screen === 'home') {
      hud();
      if (p.purpose === 'training' && $('sheet').classList.contains('open') && $('sheet').dataset.title === duckText('กองทัพเป็ด')) armyMenu();
      else if (selected && !moving) selectBuilding(selected,true);
    }
    DuckHost.backToDucks();
  }
  function receiveBudget(event, message) {
    const q = budgetRequest, b = D.duckBudget;
    if (!q || !b || !message || message.request_id !== q.nonce || q.id !== b.id) return;
    const data = message.data, reply = data && data.budget;
    if (event !== 'war' || !reply || reply.id !== b.id || data.owner !== baseOwner ||
        !Number.isSafeInteger(data.test_gems) || data.test_gems < 0) {
      if (q.op !== 'sync') toast(duckText('ยังติดต่อกระเป๋าไม่ได้ ลองอีกครั้งเมื่อมีเน็ต'));
      DuckHost.backToDucks(); return;
    }
    if (reply.denied === true && q.op === 'reserve') {
      delete D.duckBudget;
    } else {
      if (reply.amount !== b.amount || !Number.isSafeInteger(reply.spent) || reply.spent < q.spent ||
          reply.spent > b.amount || typeof reply.closed !== 'boolean') { DuckHost.backToDucks(); return; }
      const spent = Math.max(b.spent,reply.spent);
      if (reply.closed || reply.spent === b.amount) delete D.duckBudget;
      else D.duckBudget = {...b, mode:'active', spent, acked:reply.spent};
    }
    if (!writeSave()) { D.duckBudget = b; toast(duckText('พื้นที่บันทึกไม่พอ')); DuckHost.backToDucks(); return; }
    storeBalance(data.test_gems);
    if (q.op !== 'sync') toast(reply.denied ? duckText('เพชร ในบัญชีไม่พอ') : q.op === 'return' ? duckText('คืนยอดที่เหลือเข้าบัญชีแล้ว') : duckText('เพชร พร้อมใช้บนเครื่องแล้ว'));
    if ($('sheet').classList.contains('open') && $('sheet').dataset.title === duckText('กระเป๋าเพชร')) openWallet();
    if (D.duckBudget && D.duckBudget.spent > D.duckBudget.acked) syncLater();
    DuckHost.backToDucks();
  }
  let inviteClaim = null, inviteRetry, inviteAttempts = 0;
  function queueInvite(delay=700) {
    if (baseOwner === 'guest' || !walletChecked || typeof window.NovaCloud?.pendingDuckInvite !== 'function') return;
    clearTimeout(inviteRetry);
    inviteRetry=setTimeout(tryInvite,delay);
  }
  function tryInvite() {
    if (inviteClaim || navigator.onLine===false || document.hidden) return;
    if (window.duckViewingPanel || paymentOpen || googleLink || referral || raidAd || D.duckPurchase ||
        screen!=='home' || D.tut!=='done' || !D.name) { queueInvite(4000); return; }
    if (walletOwner()!==baseOwner) return;
    let code;
    try { code=NovaCloud.pendingDuckInvite(baseOwner); } catch (_) { return; }
    if (!code) return;
    if (code==='waiting') { if (++inviteAttempts<10) queueInvite(5000); return; }
    if (!/^[A-F0-9]{12}$/.test(code)) return;
    inviteClaim={id:'duck-install-'+newId(),code};
    paymentOpen=true; sentPurchase=null;
    paymentTimer=setTimeout(()=>finishInvite(false),15000);
    try { DuckHost.openPlayerPanel('account'); } catch (_) { finishInvite(false); }
  }
  function finishInvite(done) {
    if (!inviteClaim) return;
    clearTimeout(paymentTimer);
    inviteClaim=null;
    const last=sentPurchase;
    try { DuckHost.backToDucks(); } catch (_) {}
    setTimeout(()=>{if (paymentOpen && !linkRequest && !budgetRequest && !inviteClaim && sentPurchase===last) paymentOpen=false;},350);
    if (!done && ++inviteAttempts<12) queueInvite(Math.min(60000,3000*inviteAttempts));
  }
  function receiveInvite(event,msg) {
    if (!inviteClaim || msg?.request_id!==inviteClaim.id) return;
    const data=msg.data;
    if (event!=='war' || !data?.referral || data.owner!==baseOwner || walletOwner()!==baseOwner)
      return finishInvite(false);
    const state=data.referral.state;
    if (Number.isSafeInteger(data.test_gems)) {
      window.duckWalletConfirmed(baseOwner,data.test_gems,false);
      if (state==='credited') window.duckAccountGain(2000);
    }
    finishInvite(['credited','already','self','cycle','invalid','closed'].includes(state));
  }
  window.addEventListener('online',()=>{inviteAttempts=0;queueInvite();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) queueInvite();});
  // The daily notification is presentation only. Fetch the existing authenticated,
  // read-only check-in status through the same silent native panel as wallet sync.
  const dailyButton = document.getElementById('duck-checkin-shortcut');
  let dailyStatus = null, dailyTimer, dailyCheckedAt = 0;
  function dailyBadge() {
    const available = !!dailyStatus && Date.now() < dailyStatus.expires && navigator.onLine !== false;
    const state = available ? (dailyStatus.claimed ? 'claimed' : 'ready') : 'unknown';
    if (dailyButton.dataset.dailyState === state) return;
    dailyButton.dataset.dailyState = state;
    const label = duckText('เช็กอินรายวัน') + (state === 'ready' ? ' · ' + duckText('รับรางวัล') : '');
    dailyButton.setAttribute('aria-label', label);
  }
  function scheduleDaily(delay = 3000) {
    clearTimeout(dailyTimer);
    if (baseOwner === 'guest' || navigator.onLine === false || document.hidden) return;
    dailyTimer = setTimeout(refreshDaily, Math.max(500,delay));
  }
  function rememberDaily(data) {
    if (!data || data.owner !== baseOwner || baseOwner === 'guest' || walletOwner() !== baseOwner) return false;
    const c = data.checkin233;
    if (!c || typeof c.claimed !== 'boolean') return false;
    const server = Date.parse(c.server_time), reset = Date.parse(c.next_reset);
    const remaining = reset - server;
    if (!Number.isFinite(remaining) || remaining <= 0 || remaining > 25*3600000) return false;
    // A stale response may arrive after the player has already claimed today's reward.
    if(dailyStatus && (server < dailyStatus.server || (c.day===dailyStatus.day && dailyStatus.claimed && !c.claimed))) return true;
    dailyCheckedAt = Date.now();
    dailyStatus = {claimed:c.claimed, day:c.day, server, expires:dailyCheckedAt+remaining};
    dailyBadge();
    scheduleDaily(remaining+1000);
    return true;
  }
  // Also listen to authoritative responses from the check-in service iframe, including claims.
  window.duckDailyStatus = rememberDaily;
  function refreshDaily() {
    dailyBadge();
    if (baseOwner === 'guest' || navigator.onLine === false || document.hidden) return;
    if (dailyStatus && Date.now() < dailyStatus.expires && Date.now()-dailyCheckedAt < 300000) {
      scheduleDaily(dailyStatus.expires-Date.now()+1000); return;
    }
    // Do not interrupt construction, onboarding, another menu, a raid, wallet settlement or an ad.
    if (!walletChecked || paymentOpen || window.duckViewingPanel || googleLink || referral || community || raidAd ||
        D.duckPurchase || screen !== 'home' || D.tut !== 'done' || !D.name ||
        (typeof placing !== 'undefined' && placing) || (typeof moving !== 'undefined' && moving) ||
        document.getElementById('sheet').classList.contains('open') || document.getElementById('panel').classList.contains('open')) {
      scheduleDaily(5000); return;
    }
    if (walletOwner() !== baseOwner) return;
    dailyRequest = {id:'duck-daily-status-'+newId()};
    paymentOpen = true; sentPurchase = null;
    paymentTimer = setTimeout(()=>finishDaily(false),6000);
    try { DuckHost.openPlayerPanel('account'); } catch (_) { finishDaily(false); }
  }
  function finishDaily(ok) {
    const current = dailyRequest;
    if (!current || current.finished) return;
    current.finished = true;
    clearTimeout(paymentTimer);
    if (!ok) scheduleDaily(60000);
    try { DuckHost.backToDucks(); } catch (_) {}
    setTimeout(()=>{
      if (dailyRequest !== current) return;
      dailyRequest=null; paymentOpen=false;
      const next=dailyAction;dailyAction=null;if(next)next();
      if(waitingPurchase){waitingPurchase=false;setTimeout(openPurchase,0);}
    },350);
  }
  function receiveDaily(event,msg) {
    if (!dailyRequest || dailyRequest.finished || msg?.request_id !== dailyRequest.id) return;
    finishDaily(event==='war' && rememberDaily(msg.data));
  }
  window.addEventListener('online',()=>{dailyBadge();scheduleDaily();});
  window.addEventListener('offline',()=>{dailyBadge();clearTimeout(dailyTimer);});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){dailyBadge();scheduleDaily();}
  });
  dailyBadge();
  const paymentWindow = {novaCloudEvent:(event,msg) => dailyRequest ? receiveDaily(event,msg) : inviteClaim ? receiveInvite(event,msg) : linkRequest ? receiveLink(event,msg) : budgetRequest ? receiveBudget(event,msg) : receivePayment(event,msg)};
  function receiveLink(event,msg) {
    if (!paymentOpen || !linkRequest || !msg || msg.request_id !== linkRequest) return;
    clearTimeout(paymentTimer);
    const data = msg.data;
    if (event === 'war' && data && data.owner === baseOwner && walletOwner() === baseOwner &&
        data.duck_linked === true && Number.isSafeInteger(data.test_gems) && data.test_gems >= 0) {
      const income = data.granted ? 1000 + (data.new_year_gift || 0) : newWalletIncome(data.test_gems);
      if (justLinked && data.granted && income > 0) {
        const local = (D.diamondNotices || []).reduce((sum,item) => sum + item.amount,0);
        D.diamondNotices = [{amount:local + income,linkGift:income}];
      } else duckGain(income);
      storeBalance(data.test_gems);
      walletChecked = true;
      queueInvite();
      scheduleDaily(3000);
      D.linkBonusConfirmed = true;
      D.newYearGiftChecked = typeof data.new_year_received === 'boolean';
      delete D.newYearGiftPending;
      writeSave();
      if (!income && sessionStorage.getItem('duck.justSignedIn') === baseOwner)
        toast(duckText('เข้าสู่บัญชีเดิมแล้ว') + ' · ' + data.test_gems.toLocaleString() + duckText(' เพชร'));
      sessionStorage.removeItem('duck.justSignedIn');
      if (screen === 'home') hud();
      if (sheetIs(duckText('กระเป๋าเพชร'))) openWallet();
    } else retryDelay = Math.min(60000, retryDelay * 2);
    DuckHost.backToDucks();
  }
  function sendPayment() {
    if (dailyRequest) {
      if (dailyRequest.finished || sentPurchase===dailyRequest.id) return;
      sentPurchase=dailyRequest.id;
      try { NovaCloud.warRequest('test_status',JSON.stringify({checkin233:true}),dailyRequest.id); }
      catch (_) { finishDaily(false); }
      return;
    }
    if (inviteClaim) {
      if (sentPurchase===inviteClaim.id) return;
      sentPurchase=inviteClaim.id;
      try {
        NovaCloud.warRequest('test_claim',JSON.stringify({duck_referral:true,owner:baseOwner,code:inviteClaim.code}),inviteClaim.id);
      } catch (_) { finishInvite(false); }
      return;
    }
    if (linkRequest) {
      if (sentPurchase === linkRequest) return;
      sentPurchase = linkRequest;
      NovaCloud.warRequest('test_claim',JSON.stringify({duck_link:true,owner:baseOwner}),linkRequest);
      return;
    }
    if (budgetRequest) {
      const q = budgetRequest;
      if (sentPurchase === q.nonce) return;
      sentPurchase = q.nonce;
      NovaCloud.warRequest('test_claim',JSON.stringify({duck_budget:true,owner:baseOwner,id:q.id,
        op:q.op,amount:q.amount,spent:q.spent}),q.nonce);
      return;
    }
    const p = D.duckPurchase;
    if (!p || p.owner !== baseOwner) { DuckHost.backToDucks(); return; }
    if (sentPurchase === p.id) return;
    sentPurchase = p.id;
    NovaCloud.warRequest('test_claim',JSON.stringify({duck_spend:true,owner:p.owner,request_id:p.id,
      purpose:p.purpose,amount:p.amount}),p.id);
  }
  const layer = document.getElementById('duck-service-layer');
  const wait = document.getElementById('duck-service-wait');
  const status = wait.querySelector('[role="status"]');
  const gear = document.getElementById('btn-sound');
  const labels = {account:duckText('บัญชี'), wallet:duckText('กระเป๋าเพชร'), shop:duckText('ร้านค้า'), checkin:duckText('เช็กอิน')};
  let panel = null;
  wait.querySelector('button').onclick = () => DuckHost.backToDucks();
  // Use the native account panel's authenticated callback channel, as the wallet does.
  let referral = false, referralId = '', referralTimer;
  const inviteLabel = duckText('ชวนเพื่อน');
  const offer = duckText('ผู้แนะนำรับ 5,000 เพชร เพื่อนรับ 2,000 เพชร เมื่อใช้รหัสครั้งแรก');
  const inviteOrigin = 'https://nova-striker-updates.vercel.app/invite/';
  const referralPanel = document.getElementById('duck-referral');
  const inviteButton = document.getElementById('duck-invite-shortcut');
  inviteButton.onclick = () => {
    if(dailyRequest){dailyAction=()=>inviteButton.onclick();return;}
    if (paymentOpen || window.duckViewingPanel) return;
    if (navigator.onLine === false) { toast(duckText('ยังติดต่อกระเป๋าไม่ได้ ลองอีกครั้งเมื่อมีเน็ต')); return; }
    opener = inviteButton;
    if (baseOwner === 'guest' || walletOwner() !== baseOwner) {
      openSheet(inviteLabel, body => {
        body.append(h('p','',offer));
        if (baseOwner === 'guest') addLinkButton(body);
        const signIn = h('button',baseOwner === 'guest' ? 'btn' : 'btn green',duckText(baseOwner === 'guest' ? 'บัญชี' : 'เข้าสู่บัญชีเพื่อรับโบนัส'));
        signIn.onclick = () => openService(signIn,'account'); body.append(signIn);
      });
      return;
    }
    referral = true;
    DuckHost.openPlayerPanel('account');
  };
  function showReferral(data) {
    referralPanel.replaceChildren();
    function add(tag, text, cls) {
      const el = document.createElement(tag); el.className = cls || ''; el.textContent = text;
      referralPanel.append(el); return el;
    }
    function button(label, fn) {
      const el = add('button',label,'btn'); el.type='button'; el.onclick=fn; return el;
    }
    add('h2',inviteLabel);
    button('✕',() => DuckHost.backToDucks()).classList.add('invite-close');
    if (data && data.state === 'closed') { add('p',duckText('โปรแนะนำเพื่อนสิ้นสุดแล้ว')); return; }
    add('p',offer);
    const expiresAt = Date.parse('2027-03-02T00:00:00+07:00');
    const date = new Intl.DateTimeFormat(document.documentElement.lang,
      {dateStyle:'long',timeZone:'Asia/Bangkok'}).format(expiresAt - 1);
    const deadline = duckText('สิ้นสุด') + ' ' + date + ' (GMT+7)';
    add('small',deadline);
    const status=add('p','','invite-status'); status.setAttribute('role','status');
    if (!data) {
      status.textContent='…';
      button(duckText('ลองอีกครั้ง'),()=>referralRequest());
      return;
    }
    add('p',duckText('รหัสของฉัน')+' · '+data.code,'invite-code');
    const url = inviteOrigin + document.documentElement.lang + '/' + data.code;
    const pitch = duckText('กองทัพเป็ดบุกฐานแมว สร้างฐาน ฝึกเป็ด แล้วออกไปบุก');
    const headline = duckText('รีบมาเล่น Duck Clans! รับ 2,000 เพชร ก่อนหมดโปร');
    const instruction = choice(2);
    const download = duckText('ดาวน์โหลดบน Google Play');
    const invitation = [headline, instruction, deadline, pitch, download].join('\n');
    const preview = add('div','','invite-preview');
    const art = document.createElement('img');
    art.src='assets/welcome.webp'; art.alt='Duck Clans';
    const caption = document.createElement('div');
    const name = document.createElement('strong'); name.textContent=headline;
    const line = document.createElement('span'); line.textContent=instruction;
    caption.append(name,line); preview.append(art,caption);
    const shareButton = button(duckText('แชร์ให้เพื่อน'), async () => {
      if (Date.now() >= expiresAt) { showReferral({state:'closed'}); return; }
      if (window.NovaCloud && typeof NovaCloud.shareDuckInvite === 'function') {
        NovaCloud.shareDuckInvite(invitation,url,'more');
        return;
      }
      if (typeof navigator.share !== 'function') {
        status.textContent = duckText('กรุณาอัปเดต Duck Clans ใน Google Play เพื่อแชร์จากเกม');
        status.scrollIntoView({block:'nearest'});
        return;
      }
      shareButton.disabled = true;
      try {
        await navigator.share({title:headline,text:invitation,url});
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = duckText('เปิดเมนูแชร์ไม่ได้ ลองแตะแชร์อีกครั้ง');
      } finally { shareButton.disabled = false; }
    });
    shareButton.classList.add('green','invite-share');
    add('p',duckText('ชวนสำเร็จ')+' · '+data.count);
    if (data.redeemed) { status.textContent=duckText('รับโบนัสแนะนำเพื่อนแล้ว')+duckText(' · 2,000 เพชร'); return; }
    if (data.state==='self'||data.state==='cycle') status.textContent=duckText('ใช้รหัสตัวเองหรือแนะนำวนกลับไม่ได้');
    if (data.state==='invalid') status.textContent=duckText('ไม่พบรหัสนี้');
    const input=add('input',''); input.placeholder=duckText('กรอกรหัสเพื่อน'); input.setAttribute('aria-label',input.placeholder);
    input.dir='ltr'; input.maxLength=16; input.autocomplete='off'; input.spellcheck=false;
    button(duckText('ใช้รหัสเพื่อน'),()=> {
      const entered=input.value.trim().toUpperCase();
      if (!/^[A-F0-9]{12}$/.test(entered)) { status.textContent=duckText('ไม่พบรหัสนี้'); input.focus(); return; }
      referralRequest(entered);
    });
  }
  function referralRequest(code) {
    if (!referral || referralId) return;
    const id='duck-ref-'+newId();
    referralId=id;
    const status=referralPanel.querySelector('.invite-status');
    if (status) status.textContent='…';
    function failure() {
      if (referralId!==id) return;
      referralId=''; showReferral(null);
      referralPanel.querySelector('.invite-status').textContent=duckText('ลองอีกครั้ง');
    }
    referralTimer=setTimeout(failure,12000);
    try { NovaCloud.warRequest(code?'test_claim':'test_status',JSON.stringify({duck_referral:true,owner:baseOwner,code}),id); }
    catch (_) { clearTimeout(referralTimer); failure(); }
  }
  const referralWindow={novaCloudEvent(event,message) {
    if (!referral || !message || !referralId || message.request_id!==referralId) return;
    clearTimeout(referralTimer); referralId='';
    const data=message.data;
    if (event!=='war' || !data || data.owner!==baseOwner || !data.referral) {
      showReferral(null); referralPanel.querySelector('.invite-status').textContent=duckText('ลองอีกครั้ง'); return;
    }
    if (Number.isSafeInteger(data.test_gems)) window.duckWalletConfirmed(data.owner,data.test_gems,data.referral.state !== 'credited');
    if (data.referral.state === 'credited') window.duckAccountGain(2000);
    showReferral(data.referral);
  }};

  // Campaign calendar: UI only, no per-frame work and no client-side reward grants.
  // Keep unverified campaigns closed until their authoritative raid endpoints are implemented and tested.
  const campaignButton=document.getElementById('duck-campaign-shortcut');
  // Keep the complete localizations together; the server remains the eligibility authority.
  const campaignLanguage=document.documentElement.lang;
  const campaignKeys=["label","welcomeName","welcomePrize","welcomeDetail","inventionName","inventionPrize","inventionDetail","eggName","eggPrize","eggDetail","baseName","basePrize","baseDetail","until","target","planned","ended","eligible","offline","wallet"];
  const campaignLocales={
    "th":["กิจกรรม","ต้อนรับผู้บัญชาการ","2,027 เพชรพิเศษ","บัญชี Google ใหม่ที่มีสิทธิ์ รับอัตโนมัติเมื่อเชื่อมบัญชีครั้งแรก ภายใน 31 ม.ค. (เวลาไทย) ระบบตรวจสิทธิ์จากเซิร์ฟเวอร์","นักประดิษฐ์เป็ด","อันดับ 1–3: 1,000 / 600 / 300 เพชร • ร่วม 100","ประกวดเป็ดประดิษฐ์และป้อมประดิษฐ์ แยกสองประเภท ส่งแบบที่มีอยู่แล้ว ประเภทละหนึ่งผลงาน ผ่านการตรวจสอบก่อนเปิดโหวต","ชิงไข่ทองคำ","ชนะ 1 / 3 / 5 / 10 ครั้ง: 50 / 100 / 150 / 250 เพชร","สะสมชัยชนะในด่าน PvE ตามเงื่อนไข รางวัลแต่ละขั้นรับได้ครั้งเดียวเมื่อเซิร์ฟเวอร์ยืนยันผล","ฐานในฝัน","อันดับ 1–3: 1,000 / 500 / 300 เพชร • ร่วม 50","ส่งฐานจริงหนึ่งแบบ แบ่งระดับ HQ 1–5, 6–10, 11–15 ทีมงานตรวจสอบก่อนเปิดโหวต","ถึง 31 ม.ค.","แผนเปิด","เตรียมเปิด • ยังเข้าร่วมไม่ได้","สิ้นสุดแล้ว","ตามสิทธิ์บัญชี","เชื่อมอินเทอร์เน็ตก่อน","เปิดกระเป๋าเพชร"],
    "en":["Events","Welcome, Commander","2,027 bonus diamonds","Eligible new Google accounts receive the bonus automatically on first link, by Jan 31 (Bangkok time). Eligibility is checked by the server.","Duck Inventor Cup","Top 3: 1,000 / 600 / 300 diamonds • Participation: 100","Two categories: crafted ducks and crafted towers. Submit one existing design per category. Approved entries enter voting.","Golden Egg Mission","Win 1 / 3 / 5 / 10 battles: 50 / 100 / 150 / 250 diamonds","Complete eligible PvE victories. Each milestone can be rewarded once after server verification.","Dream Base Cup","Top 3: 1,000 / 500 / 300 diamonds • Participation: 50","Submit one existing base. HQ brackets: 1–5, 6–10 and 11–15. Approved entries enter voting.","Until Jan 31","Target dates","Planned • not yet open","Ended","Account eligibility","Connect to the internet first","Open diamond wallet"],
    "ja":["イベント","ようこそ、司令官","ボーナスダイヤ 2,027個","対象となる新規Googleアカウントは、1月31日（バンコク時間）までの初回連携時にボーナスを自動で受け取れます。対象資格はサーバーが確認します。","アヒル発明コンテスト","1〜3位：ダイヤ 1,000 / 600 / 300個 • 参加賞：100個","自作アヒルと自作タワーの2部門。各部門に既存の設計を1点応募できます。審査を通過した作品が投票対象になります。","黄金の卵ミッション","1 / 3 / 5 / 10勝：ダイヤ 50 / 100 / 150 / 250個","条件を満たすPvE戦で勝利しましょう。各達成報酬はサーバー確認後、1回のみ受け取れます。","夢の基地コンテスト","1〜3位：ダイヤ 1,000 / 500 / 300個 • 参加賞：50個","既存の基地を1点応募。HQレベル1〜5、6〜10、11〜15の部門別に、審査を通過した作品が投票対象になります。","1月31日まで","開催予定","準備中 • まだ参加できません","終了","アカウントの対象資格","インターネットに接続してください","ダイヤのウォレットを開く"],
    "id":["Acara","Selamat datang, Komandan","2.027 berlian bonus","Akun Google baru yang memenuhi syarat menerima bonus otomatis saat penautan pertama hingga 31 Jan (waktu Bangkok). Kelayakan diperiksa oleh server.","Lomba Penemu Bebek","3 besar: 1.000 / 600 / 300 berlian • Partisipasi: 100","Dua kategori: bebek dan menara rakitan. Kirim satu rancangan yang sudah ada per kategori. Karya yang lolos pemeriksaan masuk pemungutan suara.","Misi Telur Emas","Menang 1 / 3 / 5 / 10 kali: 50 / 100 / 150 / 250 berlian","Raih kemenangan PvE yang memenuhi syarat. Hadiah tiap target hanya dapat diterima sekali setelah verifikasi server.","Lomba Markas Impian","3 besar: 1.000 / 500 / 300 berlian • Partisipasi: 50","Kirim satu markas yang sudah ada. Kelompok HQ: 1–5, 6–10, dan 11–15. Karya yang lolos pemeriksaan masuk pemungutan suara.","Hingga 31 Jan","Tanggal rencana","Direncanakan • belum dibuka","Selesai","Kelayakan akun","Sambungkan ke internet terlebih dahulu","Buka dompet berlian"],
    "pt-BR":["Eventos","Boas-vindas, comandante","2.027 diamantes de bônus","Novas contas Google elegíveis recebem o bônus automaticamente na primeira vinculação, até 31 de janeiro (horário de Bangkok). O servidor verifica a elegibilidade.","Copa de Inventores Patos","3 primeiros: 1.000 / 600 / 300 diamantes • Participação: 100","Duas categorias: patos e torres personalizados. Envie um projeto existente por categoria. Os aprovados entram na votação.","Missão do Ovo Dourado","Vença 1 / 3 / 5 / 10 batalhas: 50 / 100 / 150 / 250 diamantes","Consiga vitórias elegíveis em PvE. Cada meta só pode ser recompensada uma vez após a verificação do servidor.","Copa da Base dos Sonhos","3 primeiros: 1.000 / 500 / 300 diamantes • Participação: 50","Envie uma base existente. Faixas de HQ: 1–5, 6–10 e 11–15. As aprovadas entram na votação.","Até 31 de jan.","Datas previstas","Planejado • ainda não aberto","Encerrado","Elegibilidade da conta","Conecte-se à internet primeiro","Abrir carteira de diamantes"],
    "es-419":["Eventos","¡Bienvenido, comandante!","2.027 diamantes de bonificación","Las cuentas nuevas de Google que cumplan los requisitos reciben el bono automáticamente al vincularse por primera vez, hasta el 31 de enero (hora de Bangkok). El servidor comprueba los requisitos.","Copa de Inventores Patos","Primeros 3: 1.000 / 600 / 300 diamantes • Participación: 100","Dos categorías: patos y torres personalizados. Envía un diseño existente por categoría. Los aprobados pasan a votación.","Misión del Huevo Dorado","Gana 1 / 3 / 5 / 10 batallas: 50 / 100 / 150 / 250 diamantes","Consigue victorias PvE que cumplan los requisitos. Cada objetivo se recompensa una sola vez tras la verificación del servidor.","Copa de la Base Soñada","Primeros 3: 1.000 / 500 / 300 diamantes • Participación: 50","Envía una base existente. Niveles de HQ: 1–5, 6–10 y 11–15. Las bases aprobadas pasan a votación.","Hasta el 31 de ene.","Fechas previstas","Planeado • aún no disponible","Finalizado","Requisitos de la cuenta","Conéctate a internet primero","Abrir cartera de diamantes"],
    "hi":["इवेंट","स्वागत है, कमांडर","2,027 बोनस हीरे","पात्र नए Google खातों को 31 जनवरी (बैंकॉक समय) तक पहली बार लिंक करने पर बोनस अपने आप मिलेगा। पात्रता सर्वर जाँचता है।","डक आविष्कार प्रतियोगिता","शीर्ष 3: 1,000 / 600 / 300 हीरे • भागीदारी: 100","दो श्रेणियाँ: खुद बनाए डक और टावर। हर श्रेणी में एक मौजूदा डिज़ाइन भेजें। स्वीकृत डिज़ाइन पर मतदान होगा।","सुनहरे अंडे का मिशन","1 / 3 / 5 / 10 जीत: 50 / 100 / 150 / 250 हीरे","पात्र PvE लड़ाइयाँ जीतें। सर्वर की पुष्टि के बाद हर लक्ष्य का इनाम एक बार ही मिलेगा।","सपनों का बेस प्रतियोगिता","शीर्ष 3: 1,000 / 500 / 300 हीरे • भागीदारी: 50","एक मौजूदा बेस भेजें। HQ स्तर: 1–5, 6–10 और 11–15। स्वीकृत बेस पर मतदान होगा।","31 जनवरी तक","प्रस्तावित तारीखें","तैयारी जारी • अभी खुला नहीं","समाप्त","खाते की पात्रता","पहले इंटरनेट से कनेक्ट करें","हीरों का वॉलेट खोलें"],
    "zh-Hans":["活动","欢迎，指挥官","2,027 额外钻石","符合资格的新 Google 账号在 1 月 31 日（曼谷时间）前首次绑定时自动获得奖励。资格由服务器核验。","鸭子发明大赛","前 3 名：1,000 / 600 / 300 钻石 • 参与奖：100","分为自制鸭子和自制炮塔两类，每类可提交一份已有设计。通过审核的作品进入投票。","金蛋争夺任务","赢得 1 / 3 / 5 / 10 场战斗：50 / 100 / 150 / 250 钻石","完成符合条件的 PvE 胜利。每项里程碑奖励经服务器核验后仅可领取一次。","梦想基地大赛","前 3 名：1,000 / 500 / 300 钻石 • 参与奖：50","提交一个已有基地。HQ 等级分组：1–5、6–10、11–15。审核通过的基地进入投票。","截至 1 月 31 日","计划日期","筹备中 • 尚未开放","已结束","账号资格","请先连接网络","打开钻石钱包"],
    "zh-Hant":["活動","歡迎，指揮官","2,027 額外鑽石","符合資格的新 Google 帳號在 1 月 31 日（曼谷時間）前首次連結時自動獲得獎勵。資格由伺服器查驗。","鴨子發明大賽","前 3 名：1,000 / 600 / 300 鑽石 • 參加獎：100","分為自製鴨子和自製砲塔兩類，每類可提交一份現有設計。通過審核的作品進入投票。","金蛋爭奪任務","贏得 1 / 3 / 5 / 10 場戰鬥：50 / 100 / 150 / 250 鑽石","達成符合條件的 PvE 勝利。每項里程碑獎勵經伺服器確認後僅可領取一次。","夢想基地大賽","前 3 名：1,000 / 500 / 300 鑽石 • 參加獎：50","提交一個現有基地。HQ 等級分組：1–5、6–10、11–15。審核通過的基地進入投票。","截至 1 月 31 日","預計日期","籌備中 • 尚未開放","已結束","帳號資格","請先連上網路","開啟鑽石錢包"],
    "ar":["الفعاليات","أهلاً بك أيها القائد","2,027 ماسة إضافية","تحصل حسابات Google الجديدة المؤهلة على الهدية تلقائياً عند الربط لأول مرة حتى 31 يناير (بتوقيت بانكوك). يتحقق الخادم من الأهلية.","كأس مخترعي البط","المراكز الثلاثة الأولى: 1,000 / 600 / 300 ماسة • المشاركة: 100","فئتان: البط والأبراج المصممة. أرسل تصميماً موجوداً واحداً لكل فئة. تدخل الأعمال المعتمدة التصويت.","مهمة البيضة الذهبية","الفوز 1 / 3 / 5 / 10 مرات: 50 / 100 / 150 / 250 ماسة","حقق انتصارات مؤهلة في معارك PvE. يمكن استلام جائزة كل مرحلة مرة واحدة بعد تحقق الخادم.","كأس القاعدة المثالية","المراكز الثلاثة الأولى: 1,000 / 500 / 300 ماسة • المشاركة: 50","أرسل قاعدة موجودة واحدة. فئات مستوى HQ: 1–5 و6–10 و11–15. تدخل القواعد المعتمدة التصويت.","حتى 31 يناير","التواريخ المبدئية","قيد الإعداد • لم تبدأ بعد","انتهت","أهلية الحساب","اتصل بالإنترنت أولاً","افتح محفظة الماس"]
  };
  const campaignLocale=Object.prototype.hasOwnProperty.call(campaignLocales,campaignLanguage)?campaignLanguage:'en';
  const campaignCopy=Object.fromEntries(campaignKeys.map((key,index)=>[key,campaignLocales[campaignLocale][index]]));
  const campaignLabel=campaignCopy.label;
  const campaignStart=Date.parse('2027-01-01T00:00:00+07:00');
  const campaignDay=86400000;
  const campaignList=[
    {key:'welcome',icon:'🎁',day:0,end:31,verified:true},
    {key:'invention',icon:'🛠️',day:4,end:18,verified:false},
    {key:'egg',icon:'🥚',day:8,end:22,verified:false},
    {key:'base',icon:'🏰',day:12,end:26,verified:false}
  ].map(item=>({...item,name:campaignCopy[item.key+'Name'],prize:campaignCopy[item.key+'Prize'],detail:campaignCopy[item.key+'Detail']}));
  function campaignDate(day) {
    return new Intl.DateTimeFormat(campaignLocale,{day:'numeric',month:'short',timeZone:'Asia/Bangkok'}).format(campaignStart+day*campaignDay);
  }
  function campaignState(entry,at) {
    if(!entry.verified)return 'planned';
    if(at>=campaignStart+entry.end*campaignDay)return 'closed';
    // Existing New Year bonus already runs server-side before the promotional calendar.
    return 'eligible';
  }
  function campaignNode(tag,cls,label) {
    const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e;
  }
  function openCampaigns() {
    if(screen!=='home'||window.duckViewingPanel||paymentOpen)return;
    if(dailyRequest){dailyAction=openCampaigns;return;}
    openSheet(campaignLabel,body=>{
      const grid=campaignNode('div','duck-campaign-list');
      const at=Date.now();
      campaignList.forEach(item=>{
        const state=campaignState(item,at);
        const card=campaignNode('article','duck-campaign-card');
        const head=campaignNode('div','duck-campaign-head');
        head.append(campaignNode('span','duck-campaign-icon',item.icon),campaignNode('h3','',item.name));
        const date=item.key==='welcome'?campaignCopy.until:campaignCopy.target+' '+campaignDate(item.day)+' – '+campaignDate(item.end-1);
        const status=campaignNode('small','duck-campaign-status',state==='planned'?campaignCopy.planned:state==='closed'?campaignCopy.ended:campaignCopy.eligible);
        const prize=campaignNode('strong','duck-campaign-prize',item.prize);
        card.dataset.campaign=item.key;
        card.dataset.state=state;
        card.append(head,campaignNode('small','duck-campaign-date',date),status,prize,campaignNode('p','',item.detail));
        if(state==='eligible'){
          if(baseOwner==='guest') {
            if(navigator.onLine===false)card.append(campaignNode('small','',campaignCopy.offline));
            else addLinkButton(card);
          } else {
            const button=campaignNode('button','btn',campaignCopy.wallet);
            button.type='button';button.onclick=()=>{openWallet();scheduleLink(0);};card.append(button);
          }
        }
        grid.append(card);
      });
      body.append(grid);
    });
  }
  if(campaignButton){
    campaignButton.querySelector('small').textContent=campaignLabel;
    campaignButton.setAttribute('aria-label',campaignLabel);
    campaignButton.onclick=openCampaigns;
  }

  // Build Together: an authenticated, moderated event using the existing native RPC bridge.
  const communityButton=document.getElementById('duck-community-shortcut');
  const communityPanel=document.getElementById('duck-community');
  const ct=(th,en)=>document.documentElement.lang==='th'?th:en;
  const communityTitle=({th:'ร่วมสร้างเกม',en:'Build Together',id:'Bangun Bersama','es-419':'Crea con nosotros','pt-BR':'Crie conosco',hi:'साथ मिलकर बनाएँ','zh-Hans':'共创游戏','zh-Hant':'共創遊戲',ja:'一緒に作ろう',ar:'نبني معاً'})[document.documentElement.lang]||'Build Together';
  communityButton.querySelector('small').textContent=communityTitle;
  communityButton.setAttribute('aria-label',communityTitle);
  let community=false, communityRequestId='', communityTimer, communityData=null, communityTab='ideas', communityPage=0, communityPassword='', communityDraft=null;
  function communityEl(tag,label,cls) {
    const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e;
  }
  function communityBtn(label,fn,cls='btn') {
    const b=communityEl('button',label,cls);b.type='button';b.onclick=fn;return b;
  }
  const communityStateNames={pending:ct('รอตรวจสอบ','Pending review'),open:ct('เปิดโหวต','Voting open'),planned:ct('กำลังพัฒนา','In development'),released:ct('สร้างแล้ว','Released'),rejected:ct('ไม่ผ่านการตรวจสอบ','Not approved'),accepted:ct('รับความคิดเห็นแล้ว','Feedback accepted')};
  communityButton.onclick=()=>{
    if(dailyRequest){dailyAction=()=>communityButton.onclick();return;}
    if(paymentOpen||window.duckViewingPanel)return;
    if(navigator.onLine===false){toast(ct('เชื่อมอินเทอร์เน็ตเพื่อร่วมกิจกรรม','Connect to the internet to participate'));return;}
    if(baseOwner==='guest'||walletOwner()!==baseOwner){
      openSheet(communityTitle,body=>{
        body.append(communityEl('h3',ct('ไอเดียของคุณเปลี่ยนเกมได้!','Your ideas can shape the game!')),communityEl('p',ct('เสนอไอเดีย รับ 1,000 เพชรเมื่อผ่านการตรวจสอบครั้งแรก เชื่อมบัญชีเพื่อร่วมกิจกรรม','Earn 1,000 diamonds for your first approved idea. Link your account to participate.')));
        if(baseOwner==='guest')addLinkButton(body);
        else body.append(communityBtn(ct('เข้าสู่บัญชี','Sign in'),()=>openService(communityButton,'account')));
      });return;
    }
    if(!writeSave()){toast(ct('บันทึกไม่สำเร็จ','Could not save'));return;}
    community=true;communityTab='ideas';communityPage=0;communityData=null;communityDraft=null;communityPassword='';opener=communityButton;
    try{DuckHost.openPlayerPanel('account');}catch(_){community=false;toast(ct('เปิดกิจกรรมไม่สำเร็จ','Could not open event'));}
  };
  function communityRequest(mode,fields={}) {
    if(!community||communityRequestId)return;
    if(walletOwner()!==baseOwner){DuckHost.backToDucks();return;}
    const id='duck-community-'+newId();communityRequestId=id;
    const status=communityPanel.querySelector('.community-status');
    if(status)status.textContent=ct('กำลังเชื่อมต่อ…','Connecting…');
    communityPanel.querySelectorAll('button:not(.community-close)').forEach(b=>b.disabled=true);
    const finish=()=>{
      if(communityRequestId!==id)return;
      communityRequestId='';showCommunity(communityData,ct('ยังติดต่อไม่ได้ กรุณาลองอีกครั้ง','Could not connect. Please retry.'));
    };
    communityTimer=setTimeout(finish,18000);
    try{NovaCloud.warRequest(['list','admin'].includes(mode)?'test_status':'test_claim',JSON.stringify({duck_community:true,owner:baseOwner,mode,page:communityPage,...fields}),id);}
    catch(_){clearTimeout(communityTimer);finish();}
  }
  function communityRefresh(){communityRequest(communityTab==='admin'&&communityPassword?'admin':'list',communityTab==='admin'&&communityPassword?{password:communityPassword}:{});}
  function communityForm(parent,kind) {
    const feedback=kind==='feedback';
    const draft=communityDraft&&communityDraft.kind===kind?communityDraft:{kind,id:newId(),title:'',body:'',agreed:false,credit_ok:false};
    communityDraft=draft;
    const reward=feedback?100:1000;
    const paid=communityData&&(feedback?communityData.feedback_rewarded:communityData.idea_rewarded);
    parent.append(communityEl('h3',feedback?ct('ความคิดเห็นถึงทีมพัฒนา','Private developer feedback'):ct('เสนอไอเดียของคุณ','Submit your idea')));
    parent.append(communityEl('p',paid?ct('คุณได้รับรางวัลกิจกรรมนี้แล้ว ยังสามารถเสนอได้อีก','You have received this event reward. You can still submit.'):ct('รับ '+reward.toLocaleString()+' เพชรสำหรับข้อเสนอแรกที่ผ่านการตรวจสอบ','Earn '+reward.toLocaleString()+' diamonds for your first approved submission.')));
    if(feedback)parent.append(communityEl('p',ct('ส่งถึงทีมพัฒนาเท่านั้น ไม่ใช่รีวิว Google Play','Private feedback to the developer, not a Google Play review.')));
    const title=communityEl('input');title.maxLength=80;title.placeholder=ct('หัวข้อ (3–80 ตัวอักษร)','Title (3–80 characters)');title.value=draft.title;title.oninput=()=>draft.title=title.value;
    const body=communityEl('textarea');body.maxLength=1200;body.rows=4;body.placeholder=ct('เล่าไอเดียหรือเหตุผล (อย่างน้อย 15 ตัวอักษร)','Describe the idea or reason (at least 15 characters)');body.value=draft.body;body.oninput=()=>draft.body=body.value;
    title.setAttribute('aria-label',title.placeholder);body.setAttribute('aria-label',body.placeholder);
    parent.append(title,body);
    const terms=communityEl('label',undefined,'community-check'),agree=communityEl('input');agree.type='checkbox';agree.checked=draft.agreed;agree.onchange=()=>draft.agreed=agree.checked;
    terms.append(agree,communityEl('span',ct('ยอมรับกติกา: ส่งเฉพาะเนื้อหาเกี่ยวกับเกม ห้ามคุกคาม เหยียด เนื้อหาลามก ข้อมูลส่วนตัว โฆษณา ลิงก์ และสแปม ผู้ดูแลลบหรือปฏิเสธได้ ไอเดียที่อนุมัติจะแสดงให้ผู้อื่นเห็น','I accept the rules: game-related content only. No harassment, hate, sexual content, personal information, ads, links or spam. Moderators may reject/remove content. Approved ideas are public.')));parent.append(terms);
    if(!feedback){
      const credit=communityEl('label',undefined,'community-check'),check=communityEl('input');check.type='checkbox';check.checked=draft.credit_ok;check.onchange=()=>draft.credit_ok=check.checked;
      credit.append(check,communityEl('span',ct('อนุญาตให้แสดงชื่อฐานในประกาศเมื่อไอเดียถูกนำไปใช้','Show my base name in the announcement if my idea is implemented.')));parent.append(credit);
    }
    parent.append(communityBtn(ct('ส่งข้อเสนอ','Submit'),()=>{
      const v=parent.closest('#duck-community').querySelector('.community-status');
      if(!draft.agreed||draft.title.trim().length<3||draft.body.trim().length<15){v.textContent=ct('กรอกข้อมูลและยอมรับกติกาก่อนส่ง','Complete the fields and accept the rules.');return;}
      communityRequest('submit',{...draft,credit: String(D.name||'').slice(0,40)});
    },'btn green'));
  }
  function communityCard(row,adminMode=false){
    const card=communityEl('article',undefined,'community-card');
    card.append(communityEl('strong',row.title),communityEl('small',(communityStateNames[row.state]||row.state)+(row.kind==='feedback'?' · '+ct('ส่วนตัว','Private'):' · '+Number(row.votes||0)+' '+ct('โหวต','votes'))));
    if(row.body)card.append(communityEl('p',row.body));
    if(row.credit && (row.state==='released'||adminMode))card.append(communityEl('p',ct('แนวคิดโดย ','Idea by ')+row.credit,'community-credit'));
    if(row.state==='released'&&row.announcement)card.append(communityEl('p','🏆 '+row.announcement,'community-credit'));
    if(row.reward)card.append(communityEl('p','💎 '+row.reward+' '+ct('ได้รับแล้ว','credited'),'community-credit'));
    const actions=communityEl('div',undefined,'community-actions');
    if(adminMode){
      if(row.reports)card.append(communityEl('small',ct('รายงาน: ','Reports: ')+row.reports));
      const setState=(state,announcement='')=>communityRequest('moderate',{id:row.id,state,password:communityPassword,announcement});
      if(row.state==='pending')actions.append(communityBtn(ct('อนุมัติ','Approve'),()=>setState(row.kind==='feedback'?'accepted':'open'),'btn green'));
      if(row.state==='open')actions.append(communityBtn(ct('กำลังพัฒนา','In development'),()=>setState('planned')));
      if(row.state==='open'||row.state==='planned'){
        const note=communityEl('input');note.maxLength=300;note.placeholder=ct('ประกาศสิ่งที่สร้างจริง','Announcement of completed feature');note.setAttribute('aria-label',note.placeholder);card.append(note);
        actions.append(communityBtn(ct('ประกาศสร้างแล้ว','Publish release'),()=>{if(note.value.trim().length>=3)setState('released',note.value.trim());else note.focus();},'btn green'));
      }
      actions.append(communityBtn(ct('ปฏิเสธ/ซ่อน','Reject / hide'),()=>{if(confirm(ct('ยืนยันซ่อนข้อเสนอนี้?','Confirm hiding this submission?')))setState('rejected');}));
    }else if(!row.own&&row.body){
      if(row.state!=='released'){
        const vote=communityBtn(row.voted?ct('✓ โหวตแล้ว','✓ Voted'):ct('👍 โหวต','👍 Vote'),()=>communityRequest('vote',{id:row.id}),'btn green');
        vote.disabled=!!row.voted;actions.append(vote);
      }
      actions.append(communityBtn(ct('รายงาน','Report'),()=>{if(confirm(ct('รายงานเนื้อหาไม่เหมาะสม?','Report inappropriate content?')))communityRequest('report',{id:row.id});}));
      actions.append(communityBtn(ct('ซ่อนผู้ส่ง','Block author'),()=>{if(confirm(ct('ซ่อนข้อเสนอทั้งหมดจากผู้ส่งนี้?','Hide all ideas from this author?')))communityRequest('block',{id:row.id});}));
    }
    if(actions.children.length)card.append(actions);
    return card;
  }
  function showCommunity(data,message=''){
    if(!community)return;
    communityPanel.replaceChildren();
    const header=communityEl('div',undefined,'community-head');
    header.append(communityEl('h2',communityTitle),communityBtn('✕',()=>DuckHost.backToDucks(),'btn community-close'));
    communityPanel.append(header);
    const content=communityEl('div',undefined,'community-content');
    communityPanel.append(content);
    if(communityTab==='ideas')content.append(communityEl('p',ct('มาร่วมกำหนดอนาคต Duck Clans! เสนอไอเดียแรกที่ผ่านการตรวจสอบ รับ 1,000 เพชร','Shape the future of Duck Clans! Earn 1,000 diamonds for your first approved idea.'),'community-banner'));
    const tabs=communityEl('div',undefined,'community-actions');
    const entries=[['ideas',ct('โหวต / ประกาศ','Vote / news')],['submit',ct('เสนอไอเดีย','Suggest')],['mine',ct('ของฉัน','Mine')],['feedback',ct('ความคิดเห็น +100','Feedback +100')]];
    if(data?.admin)entries.push(['admin',ct('ผู้ดูแล','Moderate')]);
    entries.forEach(([id,label])=>{const b=communityBtn(label,()=>{communityTab=id;communityPage=0;showCommunity(communityData);if(id==='ideas')communityRefresh();},'btn');b.setAttribute('aria-pressed',String(id===communityTab));tabs.append(b);});
    content.append(tabs);
    const status=communityEl('p',message,'community-status');status.setAttribute('role','status');content.append(status);
    if(!data){content.append(communityBtn(ct('โหลดรายการ','Load ideas'),communityRefresh));return;}
    if(communityTab==='submit'||communityTab==='feedback'){communityForm(content,communityTab==='submit'?'idea':'feedback');return;}
    if(communityTab==='admin'){
      const pw=communityEl('input');pw.type='password';pw.autocomplete='off';pw.placeholder=ct('รหัสผ่านผู้ดูแลเดิม','Existing admin password');pw.setAttribute('aria-label',pw.placeholder);
      if(!communityPassword)content.append(pw,communityBtn(ct('เข้าสู่ระบบผู้ดูแล','Unlock moderation'),()=>{communityPassword=pw.value;communityRefresh();}));
      else{
        content.append(communityBtn(ct('ล็อกผู้ดูแล','Lock moderation'),()=>{communityPassword='';communityData.queue=null;showCommunity(communityData);}));
        if(data.queue===null)content.append(communityBtn(ct('โหลดคิว','Load queue'),communityRefresh));
      }
    }
    const rows=communityTab==='mine'?data.mine:communityTab==='admin'?(communityPassword?data.queue:[]):data.ideas;
    if(Array.isArray(rows)){
      rows.forEach(row=>content.append(communityCard(communityTab==='mine'?{...row,own:true}:row,communityTab==='admin')));
      if(!rows.length)content.append(communityEl('p',ct('ยังไม่มีรายการ','No entries yet.')));
      if(communityTab!=='mine'&&(rows.length===20||communityPage>0)){
        const pager=communityEl('div',undefined,'community-actions');
        if(communityPage>0)pager.append(communityBtn(ct('ก่อนหน้า','Previous'),()=>{communityPage--;communityRefresh();}));
        if(rows.length===20)pager.append(communityBtn(ct('ถัดไป','Next'),()=>{communityPage++;communityRefresh();}));content.append(pager);
      }
    }
    if(communityTab!=='admin'||communityPassword)content.append(communityBtn(ct('รีเฟรช','Refresh'),communityRefresh));
  }
  const communityWindow={novaCloudEvent(event,message){
    if(!community||!message||!communityRequestId||message.request_id!==communityRequestId)return;
    clearTimeout(communityTimer);communityRequestId='';
    const d=message.data;
    if(event!=='war'||!d||d.owner!==baseOwner||!d.community){showCommunity(communityData,ct('ไม่สำเร็จ กรุณาลองใหม่','Request failed. Please retry.'));return;}
    if(d.community.error){communityPassword='';showCommunity(communityData,ct('รหัสผ่านไม่ถูกต้องหรือถูกล็อก','Incorrect or locked admin password.'));return;}
    if(Number.isSafeInteger(d.test_gems))window.duckWalletConfirmed(d.owner,d.test_gems,true);
    communityData=d.community;
    if(communityData.state==='submitted'){communityDraft=null;communityTab='mine';}
    const messages={submitted:ct('ส่งแล้ว รอทีมงานตรวจสอบ','Submitted for moderation'),slow_down:ct('กรุณารอสักครู่หรือรอคำตอบเดิม','Please wait before submitting again'),voted:ct('บันทึกคะแนนแล้ว','Vote saved'),reported:ct('ส่งรายงานแล้ว','Report sent'),blocked:ct('ซ่อนผู้ส่งแล้ว','Author blocked'),moderated:ct('บันทึกสถานะแล้ว','Status saved')};
    showCommunity(communityData,messages[communityData.state]||'');
  }};

  let languageReload = false;
  window.duckReloadLanguage = function () {
    languageReload = true;
    // Returning true from duckClosePanel asks native 53 to load the base URL itself.
    // A browser preview has no native host. Keep that path usable too.
    const native = window.DuckHost && typeof DuckHost.openPlayerPanel === 'function';
    setTimeout(() => location.reload(), native ? 1800 : 100);
    const retry = document.getElementById('language-load-retry');
    setTimeout(() => { retry.hidden=false; retry.onclick=()=>location.reload(); },5000);
    if (native) DuckHost.openPlayerPanel('account');
  };
  // Route the user's tap to the verified native ad without loading the account iframe.
  let raidAd=null;
  window.duckPlayRaidVideo=function(ticket,done) {
    if (raidAd || !window.DuckHost || typeof window.NovaAds?.rewardVerified!=='function') return done('unavailable');
    raidAd={ticket,done,status:'interrupted'};
    try { DuckHost.openPlayerPanel('checkin'); } catch (_) { raidAd=null; done('unavailable'); }
  };
  const raidAdEvents={
    novaRewardStatus(status) {
      if(!raidAd) return;
      if(status==='loading' && NovaAds.cancelRewardLoad254) NovaAds.cancelRewardLoad254(raidAd.ticket);
      raidAd.status=status==='closed'?'closed':'unavailable';
      DuckHost.backToDucks();
    },
    novaRewardEarned(id) {
      if(!raidAd) return;
      // The signed AdMob callback settles the bonus even if the app exits here.
      NovaAds.acknowledgeReward(id);
      raidAd.status='earned'; DuckHost.backToDucks();
    }
  };
  window.duckBeginPanel = function (entry) {
    if (googleLink) {
      window.duckViewingPanel = true; closeSheet(); layer.hidden = false; wait.hidden = false;
      status.textContent = duckText('เชื่อมด้วย Google'); return;
    }
    if (raidAd) { window.duckViewingPanel=true; return; }
    if (languageReload) { DuckHost.backToDucks(); return; }
    if (community) {
      window.duckViewingPanel=true; closeSheet(); layer.hidden=false; wait.hidden=true; communityPanel.hidden=false; showCommunity(null); return;
    }
    if (referral) {
      window.duckViewingPanel=true; closeSheet(); layer.hidden=false; wait.hidden=true;
      referralPanel.hidden=false; showReferral(null); return;
    }
    if (paymentOpen) { sendPayment(); return; }
    window.duckViewingPanel = true;
    closeSheet();
    layer.hidden = false;
    wait.hidden = false;
    status.textContent = duckText('กำลังเปิด') + labels[entry] + '…';
    wait.querySelector('button').focus();
  };
  window.duckPanelProgress = function (message) {
    const percent = message.match(/\d+%/);
    if (percent) status.textContent = duckText('กำลังเตรียมเมนู ') + percent[0];
  };
  window.duckPanelError = function () {
    if (panel) panel.remove();
    panel = null;
    wait.hidden = false;
    status.textContent = duckText('เปิดเมนูไม่สำเร็จ กรุณากลับฐานแล้วลองอีกครั้ง');
  };
  window.duckPanelWindow = () => googleLink ? googleEvents : raidAd ? raidAdEvents : community ? communityWindow : referral ? referralWindow : paymentOpen ? paymentWindow : panel && panel.contentWindow;
  window.duckLoadPanel = function (entry, generation) {
    if (googleLink) {
      DuckHost.panelLoaded(generation,true);
      if (!googleLink.started) {
        googleLink.started = true;
        try { NovaCloud.login(); } catch (_) { DuckHost.backToDucks(); }
      }
      return;
    }
    if (raidAd) {
      if(!raidAd.started) {
        raidAd.started=true;
        try { NovaAds.rewardVerified('cf65bf96-642f-4bf1-b5c5-92e2bf80370f',raidAd.ticket); }
        catch (_) { raidAdEvents.novaRewardStatus('unavailable'); }
      }
      return;
    }
    if (languageReload) return;
    if (community) { DuckHost.panelLoaded(generation,true); communityRefresh(); return; }
    if (referral) { DuckHost.panelLoaded(generation,true); referralRequest(); return; }
    if (paymentOpen) { sendPayment(); return; }
    if (panel) panel.remove();
    const frame = document.createElement('iframe');
    panel = frame;
    frame.title = labels[entry];
    frame.style.visibility = 'hidden';
    const fail = () => { if (panel === frame) DuckHost.panelLoaded(generation, false); };
    frame.onerror = fail;
    frame.onload = function () {
      if (panel !== frame) return;
      const service = frame.contentWindow;
      if (!service.novaPatchReady || service.novaPatchError) return fail();
      const script = service.document.createElement('script');
      script.src = 'duck/services.js';
      script.onerror = fail;
      script.onload = function () {
        if (panel !== frame) return;
        try { service.duckOpenService(entry); } catch (error) { fail(); return; }
        wait.hidden = true;
        frame.style.visibility = 'visible';
        frame.focus();
        DuckHost.panelLoaded(generation, true);
      };
      service.document.body.append(script);
    };
    frame.src = '../index.html';
    layer.append(frame);
  };
  window.duckClosePanel = function () {
    if (raidAd) {
      const ad=raidAd; raidAd=null; window.duckViewingPanel=false;
      ad.done(ad.status); restoreGameAds(); return false;
    }
    if (languageReload) return true;
    if (community) {
      clearTimeout(communityTimer);community=false;communityRequestId='';communityPassword='';communityData=null;communityDraft=null;communityPanel.hidden=true;communityPanel.replaceChildren();
    }
    if (referral) {
      clearTimeout(referralTimer); referral=false; referralId='';
      referralPanel.hidden=true; referralPanel.replaceChildren();
    }
    const wasLink = !!googleLink;
    if (googleLink) clearTimeout(googleLink.returnTimer);
    googleLink = null;
    if (inviteClaim) { inviteClaim=null; queueInvite(6000); }
    const wasPayment = paymentOpen;
    if(dailyRequest){
      if(!dailyRequest.finished)scheduleDaily(60000);
      dailyRequest=null;
    }
    budgetRequest = null; linkRequest = null;
    clearTimeout(paymentTimer);
    paymentOpen = false;
    if (panel) panel.remove();
    panel = null;
    layer.hidden = true;
    window.duckViewingPanel = false;
    // A wallet payment cannot change the signed-in account; skip the synchronous Keystore read.
    if (!wasPayment) {
      const owner = walletOwner() || 'guest';
      if (owner !== baseOwner) {
        // Do not consume a guest notice while Android reloads the linked save.
        window.duckViewingPanel = true;
        if (owner !== 'guest') sessionStorage.setItem('duck.justSignedIn', owner);
        return true;
      }
    }
    if (baseOwner === 'guest') localStorage.removeItem('duck.linkingGuest');
    if (wasLink && baseOwner === 'guest') offerLink();
    restoreGameAds();
    window.duckRefreshTotal();
    if (!wasPayment) (opener && opener.isConnected ? opener : gear).focus();
    if (queuedService) {
      const next = queuedService; queuedService = null;
      opener = next.button; DuckHost.openPlayerPanel(next.entry);
    }
    if (dailyAction) { const next=dailyAction;dailyAction=null;setTimeout(next,0); }
    if (waitingPurchase) { waitingPurchase = false; setTimeout(openPurchase,0); }
    else if (!wasPayment && (D.duckPurchase || D.duckBudget && (D.duckBudget.mode !== 'active' || D.duckBudget.spent > D.duckBudget.acked))) syncLater();
    scheduleLink();
    return false;
  };
  // Reuse the saved receipt ID if the previous session ended before its reply.
  if (document.readyState === 'complete') setTimeout(openPurchase, 350);
  else window.addEventListener('load', () => setTimeout(openPurchase, 350), {once:true});
  window.addEventListener('online', openPurchase);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { openPurchase(); restoreGameAds(); }
  });
  restoreGameAds();
})();

