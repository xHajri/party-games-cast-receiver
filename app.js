(() => {
  'use strict';

  const NAMESPACE = 'urn:x-cast:com.partygames.tv';
  const app = document.getElementById('app');
  let state = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function colorHex(argb) {
    if (argb === null || argb === undefined) return '#7c4dff';
    let number = Number(argb);
    if (!Number.isFinite(number)) return '#7c4dff';
    number = number >>> 0;
    return `#${(number & 0xFFFFFF).toString(16).padStart(6, '0')}`;
  }

  function playerColor(name) {
    return colorHex(state?.playerColors?.[name]);
  }

  function sortedScores(scores = {}) {
    return Object.entries(scores).sort((a, b) => Number(b[1]) - Number(a[1]));
  }

  function dot(name) {
    const color = playerColor(name);
    return `<span class="dot" style="background:${color};color:${color}"></span>`;
  }

  function renderLobby() {
    const players = state.players || [];
    app.innerHTML = `
      <section class="center-card">
        <div class="brand">PARTY GAMES</div>
        <div class="room-label">كود الغرفة</div>
        <div class="room-code">${escapeHtml(state.roomCode)}</div>
        <div class="players-title">اللاعبون ${players.length}/8</div>
        <div class="players-grid">
          ${players.length ? players.map(name => `
            <div class="player-chip">${dot(name)}<span>${escapeHtml(name)}</span></div>
          `).join('') : '<div class="empty">بانتظار اللاعبين…</div>'}
        </div>
        <div class="muted" style="font-size:26px;margin-top:26px">بانتظار بدء المسابقة…</div>
      </section>`;
  }

  function topBar(showTimer = true) {
    const seconds = Number(state.secondsLeft || 0);
    return `<div class="topbar">
      <div class="progress">السؤال ${Number(state.questionIndex || 0) + 1} / ${Number(state.totalQuestions || 0)}</div>
      ${showTimer ? `<div class="timer ${seconds <= 5 ? 'danger' : ''}">⏱ ${seconds}</div>` : ''}
    </div>`;
  }

  function optionCards(correctIndex = null) {
    return (state.options || []).map((text, index) => `
      <div class="option ${correctIndex === index ? 'correct' : ''}">${escapeHtml(text)}</div>
    `).join('');
  }

  function renderQuestion() {
    app.innerHTML = `
      ${topBar(true)}
      <div class="question">${escapeHtml(state.question)}</div>
      <div class="options">${optionCards(null)}</div>`;
  }

  function renderRevealed() {
    const players = state.players || [];
    const correctIndex = Number(state.correctAnswer);
    const correctText = state.options?.[correctIndex] ?? '';
    const answers = state.playerAnswers || {};
    const roundPoints = state.roundPoints || {};
    const ranking = sortedScores(state.scores || {});

    app.innerHTML = `
      ${topBar(false)}
      <div class="question" style="font-size:clamp(30px,3vw,52px);margin:8px auto 12px">${escapeHtml(state.question)}</div>
      <div class="results-layout">
        <section class="panel">
          <div class="panel-title">إجابات اللاعبين</div>
          <div class="answers-list">
            ${players.map(name => {
              const answerIndex = answers[name];
              const hasAnswer = answerIndex !== undefined && answerIndex !== null;
              const answerText = hasAnswer ? (state.options?.[Number(answerIndex)] ?? '—') : 'لم يجب';
              const isCorrect = hasAnswer && Number(answerIndex) === correctIndex;
              const gained = Number(roundPoints[name] || 0);
              return `<div class="answer-row">
                ${dot(name)}
                <div class="answer-name">${escapeHtml(name)}</div>
                <div class="answer-text">${escapeHtml(answerText)} ${isCorrect ? '✅' : hasAnswer ? '✖' : '⌛'}</div>
                <div class="points">+${gained}</div>
              </div>`;
            }).join('')}
          </div>
          <div class="correct-box">✅ الإجابة الصحيحة: ${escapeHtml(correctText)}</div>
        </section>
        <section class="panel">
          <div class="panel-title">الترتيب الحالي</div>
          <div class="ranking-list">
            ${ranking.map(([name, score], index) => `<div class="rank-row">
              <div>#${index + 1}</div>
              ${dot(name)}
              <div class="rank-name">${escapeHtml(name)}</div>
              <div class="points">${Number(score)} نقطة</div>
            </div>`).join('')}
          </div>
        </section>
      </div>`;
  }

  function renderFinal() {
    const ranking = sortedScores(state.scores || {});
    app.innerHTML = `
      <section class="final">
        <div class="trophy">🏆</div>
        <div class="final-title">النتيجة النهائية</div>
        ${ranking.length ? `<div class="winner">${escapeHtml(ranking[0][0])}</div>` : ''}
        <div class="ranking-list">
          ${ranking.map(([name, score], index) => `<div class="rank-row">
            <div>#${index + 1}</div>
            ${dot(name)}
            <div class="rank-name">${escapeHtml(name)}</div>
            <div class="points">${Number(score)} نقطة</div>
          </div>`).join('')}
        </div>
      </section>`;
  }

  function render() {
    if (!state) return;
    app.className = 'stage';

    switch (state.phase) {
      case 'lobby': renderLobby(); break;
      case 'question': renderQuestion(); break;
      case 'revealed': renderRevealed(); break;
      case 'finalRanking': renderFinal(); break;
      default: renderLobby();
    }
  }

  const context = cast.framework.CastReceiverContext.getInstance();
  const options = new cast.framework.CastReceiverOptions();
  options.disableIdleTimeout = true;
  options.customNamespaces = {
    [NAMESPACE]: cast.framework.system.MessageType.JSON,
  };

  context.addCustomMessageListener(NAMESPACE, event => {
    try {
      state = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      render();
    } catch (error) {
      console.error('Invalid PARTY GAMES state', error, event.data);
    }
  });

  context.start(options);
})();
