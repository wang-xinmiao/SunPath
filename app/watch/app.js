(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const validShapes = new Set(['rect', 'round']);
  const validThemes = new Set(['dark', 'light']);
  const shape = validShapes.has(params.get('shape')) ? params.get('shape') : 'rect';
  const theme = validThemes.has(params.get('theme')) ? params.get('theme') : 'dark';

  root.dataset.shape = shape;
  root.dataset.theme = theme;

  const screens = [...document.querySelectorAll('.screen')];
  const nav = document.getElementById('watchNav');
  const navButtons = [...document.querySelectorAll('.nav-button')];
  const toast = document.getElementById('toast');
  const clock = document.getElementById('clock');
  const voiceButton = document.getElementById('voiceButton');
  const conversation = document.getElementById('conversation');
  const saveMoodButton = document.getElementById('saveMoodButton');
  const startSuggestionButton = document.getElementById('startSuggestionButton');
  const timerTitle = document.getElementById('timerTitle');
  const timerTime = document.getElementById('timerTime');
  const timerHint = document.getElementById('timerHint');
  const timerRing = document.getElementById('timerRing');
  const pauseTimerButton = document.getElementById('pauseTimerButton');
  const endTimerButton = document.getElementById('endTimerButton');
  const abnormalAlert = document.getElementById('abnormalAlert');
  const dismissAlertButton = document.getElementById('dismissAlertButton');
  const alertSuggestionButton = document.getElementById('alertSuggestionButton');
  const saveProfileButton = document.getElementById('saveProfileButton');
  const profileName = document.getElementById('profileName');
  const profileSchool = document.getElementById('profileSchool');
  const profileWatchModel = document.getElementById('profileWatchModel');
  const profileDisplayName = document.querySelector('.profile-hero h1');
  const customInterest = document.getElementById('customInterest');
  const addInterestButton = document.getElementById('addInterestButton');
  const demoButton = document.getElementById('demoButton');
  const loginButton = document.getElementById('loginButton');
  const oppoLoginButton = document.getElementById('oppoLoginButton');
  const sendCodeButton = document.getElementById('sendCodeButton');
  const loginAccount = document.getElementById('loginAccount');
  const loginCode = document.getElementById('loginCode');
  const durationPicker = document.getElementById('durationPicker');
  const selectedDurationLabel = document.getElementById('selectedDurationLabel');
  const reflectionVoiceButton = document.getElementById('reflectionVoiceButton');
  const reflectionText = document.getElementById('reflectionText');
  const saveReflectionButton = document.getElementById('saveReflectionButton');
  const sharedMethodMood = document.getElementById('sharedMethodMood');
  const sharedMethodText = document.getElementById('sharedMethodText');
  const shareMethodButton = document.getElementById('shareMethodButton');
  const communitySuggestions = document.getElementById('communitySuggestions');
  const communityCount = document.getElementById('communityCount');
  const cycleMetric = document.getElementById('cycleMetric');
  const cycleSettingRow = document.getElementById('cycleSettingRow');
  const timerRingElement = document.getElementById('timerRing');

  const topLevelScreens = new Set(['home', 'chat', 'review', 'profile']);
  const state = {
    currentScreen: 'welcome',
    homeAlertShown: false,
    registrationMode: false,
    previousScreens: [],
    selectedMood: '平静',
    selectedContext: '考试',
    selectedSuggestion: {
      title: '一分钟呼吸',
      duration: 60
    },
    timer: {
      total: 60,
      remaining: 60,
      running: false,
      intervalId: null
    },
    profile: {
      name: '',
      school: '',
      watchModel: '',
      gender: 'female',
      interests: ['冥想'],
      personalization: true,
      cycle: true,
      analytics: false
    },
    sharedMethods: [
      {
        mood: '焦虑',
        method: '去操场慢走 10 分钟',
        score: 86,
        duration: 600
      }
    ]
  };

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          width: 18,
          height: 18,
          'stroke-width': 2
        }
      });
    }
  }

  function showToast(message) {
    window.clearTimeout(showToast.timeoutId);
    toast.textContent = message;
    toast.classList.add('is-visible');
    showToast.timeoutId = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2100);
  }

  function showAbnormalAlert() {
    state.homeAlertShown = true;
    abnormalAlert.classList.add('is-visible');
    abnormalAlert.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => dismissAlertButton.focus(), 80);
  }

  function hideAbnormalAlert() {
    abnormalAlert.classList.remove('is-visible');
    abnormalAlert.setAttribute('aria-hidden', 'true');
  }

  function appendAssistantMessage(text) {
    const message = document.createElement('div');
    message.className = 'message assistant-message';
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    message.append(paragraph);
    conversation.append(message);
    conversation.scrollTop = conversation.scrollHeight;
  }

  function getSelectedInterests() {
    return [...document.querySelectorAll('.preference-chip[aria-pressed="true"]')]
      .map((button) => button.dataset.interest);
  }

  function collectProfile() {
    return {
      name: profileName.value.trim(),
      school: profileSchool.value.trim(),
      watchModel: profileWatchModel.value.trim(),
      gender: state.profile.gender || 'female',
      interests: getSelectedInterests(),
      personalization: document.getElementById('personalizationToggle').checked,
      cycle: document.getElementById('cycleToggle').checked,
      analytics: document.getElementById('analyticsToggle').checked
    };
  }

  function applyProfileToForm(profile) {
    profileName.value = profile.name || '';
    profileSchool.value = profile.school || '';
    profileWatchModel.value = profile.watchModel || '';
    document.querySelectorAll('[data-gender]').forEach((button) => {
      const selected = button.dataset.gender === profile.gender;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    updateCycleVisibility();
    document.getElementById('personalizationToggle').checked = Boolean(profile.personalization);
    document.getElementById('cycleToggle').checked = Boolean(profile.cycle);
    document.getElementById('analyticsToggle').checked = Boolean(profile.analytics);

    document.querySelectorAll('.preference-chip').forEach((button) => {
      const selected = profile.interests.includes(button.dataset.interest);
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    profileDisplayName.textContent = profile.name ? `${profile.name}，你好` : '完善你的偏好';
  }

  function updateCycleVisibility() {
    const showCycle = state.profile.gender === 'female';
    cycleMetric.hidden = !showCycle;
    cycleSettingRow.hidden = !showCycle;
    if (!showCycle) document.getElementById('cycleToggle').checked = false;
  }

  function renderCommunitySuggestions() {
    communitySuggestions.replaceChildren();
    state.sharedMethods.slice(0, 2).forEach((item) => {
      const button = document.createElement('button');
      button.className = 'community-item';
      button.type = 'button';

      const icon = document.createElement('i');
      icon.dataset.lucide = item.mood === '睡不好' ? 'moon-star' : 'heart-handshake';
      icon.setAttribute('aria-hidden', 'true');

      const copy = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = item.method;
      const subtitle = document.createElement('small');
      subtitle.textContent = `适合${item.mood} · 来自其他用户`;
      copy.append(title, subtitle);

      const score = document.createElement('em');
      score.textContent = `${item.score}%`;

      button.append(icon, copy, score);
      button.addEventListener('click', () => {
        state.selectedSuggestion = {
          title: item.method,
          duration: Number(item.duration) || 600,
          action: 'timer'
        };
        selectedDurationLabel.textContent = `${Math.round(state.selectedSuggestion.duration / 60)} 分钟`;
        durationPicker.hidden = false;
        startSuggestionButton.querySelector('span').textContent = `开始${item.method}`;
        showToast('已选择用户经验方法');
      });

      communitySuggestions.append(button);
    });
    communityCount.textContent = `${state.sharedMethods.length} 条`;
    refreshIcons();
  }

  function loadSharedMethods() {
    try {
      const saved = JSON.parse(window.localStorage.getItem('sunpath-shared-methods') || 'null');
      if (Array.isArray(saved) && saved.length) state.sharedMethods = saved;
    } catch (error) {
      console.warn('Shared method storage is unavailable.', error);
    }
    renderCommunitySuggestions();
  }

  function finishOnboarding(message = '登录成功，欢迎回来') {
    try {
      window.localStorage.setItem('sunpath-onboarded', '1');
    } catch (error) {
      console.warn('Onboarding storage is unavailable.', error);
    }
    state.registrationMode = false;
    state.homeAlertShown = false;
    navigate('home');
    showToast(message);
  }

  function loadProfile() {
    try {
      const saved = JSON.parse(window.localStorage.getItem('sunpath-profile') || 'null');
      if (saved && typeof saved === 'object') {
        state.profile = {
          ...state.profile,
          ...saved,
          interests: Array.isArray(saved.interests) && saved.interests.length ? saved.interests : state.profile.interests
        };
      }
    } catch (error) {
      console.warn('Profile storage is unavailable in this preview.', error);
    }
    applyProfileToForm(state.profile);
  }

  function updateNav(screenName) {
    navButtons.forEach((button) => {
      const active = button.dataset.go === screenName;
      button.classList.toggle('is-active', active);
      if (active) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }

  function navigate(screenName, options = {}) {
    const { push = true, silent = false } = options;
    const target = screens.find((screen) => screen.dataset.screen === screenName);
    if (!target || screenName === state.currentScreen) return;

    if (push && state.currentScreen) {
      state.previousScreens.push(state.currentScreen);
      if (state.previousScreens.length > 12) state.previousScreens.shift();
    }

    screens.forEach((screen) => {
      const active = screen === target;
      screen.classList.toggle('is-active', active);
      screen.setAttribute('aria-hidden', String(!active));
    });

    state.currentScreen = screenName;
    nav.classList.toggle('is-hidden', !topLevelScreens.has(screenName));

    if (screenName === 'home' && !state.homeAlertShown) {
      window.setTimeout(() => {
        if (state.currentScreen === 'home' && !state.homeAlertShown) showAbnormalAlert();
      }, 700);
    }
    updateNav(topLevelScreens.has(screenName) ? screenName : '');

    const scroller = target.querySelector('.screen-scroll');
    if (scroller) scroller.scrollTop = 0;

    if (!silent) {
      window.parent?.postMessage({
        type: 'sunpath:navigate',
        screen: screenName
      }, '*');
    }
  }

  function goBack() {
    const previous = state.previousScreens.pop() || 'home';
    navigate(previous, { push: false });
  }

  function updateClock() {
    const now = new Date();
    clock.textContent = new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(now);
  }

  function selectSingle(button, selector, selectedClass = 'is-selected') {
    document.querySelectorAll(selector).forEach((item) => {
      const selected = item === button;
      item.classList.toggle(selectedClass, selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    timerTime.textContent = formatTime(state.timer.remaining);
    const elapsed = state.timer.total - state.timer.remaining;
    const progress = state.timer.total ? (elapsed / state.timer.total) * 360 : 0;
    timerRing.style.setProperty('--progress', `${progress}deg`);

    if (state.timer.remaining <= 0) {
      timerHint.textContent = '完成得很稳，记录一下此刻的感受';
    } else if (state.selectedSuggestion.title.includes('呼吸')) {
      const breathPhase = elapsed % 10;
      timerHint.textContent = breathPhase < 4 ? '现在吸气' : '现在呼气';
    } else if (state.selectedSuggestion.title.includes('走')) {
      timerHint.textContent = '保持轻松步调，能说话就好';
    } else {
      timerHint.textContent = '按自己的节奏来就好';
    }
  }

  function stopTimerInterval() {
    if (state.timer.intervalId) {
      window.clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
  }

  function setPauseIcon(isPaused) {
    timerRingElement.classList.toggle('is-paused', isPaused);
    pauseTimerButton.innerHTML = '';
    const icon = document.createElement('i');
    icon.dataset.lucide = isPaused ? 'play' : 'pause';
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = isPaused ? '继续' : '暂停';
    pauseTimerButton.append(icon, label);
    refreshIcons();
  }

  function startTimer(duration, title) {
    stopTimerInterval();
    timerTitle.textContent = title;
    timerRingElement.classList.toggle('is-breathing', title.includes('呼吸'));
    state.selectedSuggestion.title = title;
    state.timer.total = duration;
    state.timer.remaining = duration;
    state.timer.running = true;
    setPauseIcon(false);
    updateTimerDisplay();
    navigate('timer');

    state.timer.intervalId = window.setInterval(() => {
      if (!state.timer.running) return;
      state.timer.remaining = Math.max(0, state.timer.remaining - 1);
      updateTimerDisplay();

      if (state.timer.remaining === 0) {
        state.timer.running = false;
        stopTimerInterval();
        setPauseIcon(true);
        showToast('这次调节完成了');
        window.parent?.postMessage({ type: 'sunpath:timer-complete' }, '*');
      }
    }, 1000);
  }

  document.querySelectorAll('[data-go]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.hasAttribute('data-register')) state.registrationMode = true;
      navigate(button.dataset.go);
    });
  });

  demoButton.addEventListener('click', () => {
    state.homeAlertShown = false;
    navigate('home');
    showToast('正在体验演示模式');
  });

  sendCodeButton.addEventListener('click', () => {
    if (!loginAccount.value.trim()) {
      showToast('请先输入手机号或邮箱');
      return;
    }
    showToast('验证码已发送');
    sendCodeButton.textContent = '重新获取';
  });

  loginButton.addEventListener('click', () => {
    if (loginAccount.value.trim().length < 4 || loginCode.value.trim().length < 4) {
      showToast('请填写登录账号和验证码');
      return;
    }
    finishOnboarding();
  });

  oppoLoginButton.addEventListener('click', () => finishOnboarding('已使用演示 OPPO 账号登录'));

  document.querySelectorAll('[data-gender]').forEach((button) => {
    button.addEventListener('click', () => {
      selectSingle(button, '[data-gender]');
      state.profile.gender = button.dataset.gender;
      updateCycleVisibility();
    });
  });

  document.querySelectorAll('[data-back]').forEach((button) => {
    button.addEventListener('click', goBack);
  });

  document.querySelectorAll('.mood-option').forEach((button) => {
    button.addEventListener('click', () => {
      selectSingle(button, '.mood-option');
      state.selectedMood = button.dataset.mood;
    });
  });

  document.querySelectorAll('.chip').forEach((button) => {
    button.addEventListener('click', () => {
      selectSingle(button, '.chip');
      state.selectedContext = button.textContent.trim();
    });
  });

  saveMoodButton.addEventListener('click', () => {
    const userMessage = document.createElement('div');
    userMessage.className = 'message user-message';
    const paragraph = document.createElement('p');
    paragraph.textContent = `刚刚记录：${state.selectedMood} · ${state.selectedContext}`;
    userMessage.append(paragraph);
    conversation.append(userMessage);

    const analysis = state.selectedMood === '疲惫' || state.selectedMood === '低落'
      ? `结合你刚才的“${state.selectedMood}”记录，以及当前压力偏高、HRV 低于个人基线和睡眠 6 小时 18 分，可能更接近恢复不足。今晚可以优先减少刺激并提前休息。`
      : `你记录了“${state.selectedMood}”，但当前压力与 HRV 仍显示偏紧。两种信息并不完全一致，我会在后续记录中继续观察，不急着下结论。`;

    appendAssistantMessage(analysis);
    showToast('已记录并生成个性化分析');
    window.setTimeout(() => navigate('chat'), 320);
  });

  document.querySelectorAll('.suggestion-card').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.suggestion-card').forEach((item) => {
        const selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-checked', String(selected));
      });

      const action = button.dataset.action || 'timer';
      state.selectedSuggestion = {
        title: button.dataset.title,
        duration: action === 'reflection' ? 0 : Number(button.dataset.duration || 300),
        action
      };

      durationPicker.hidden = action === 'reflection';
      startSuggestionButton.querySelector('span').textContent = action === 'reflection'
        ? '开始写下最焦虑的事'
        : `开始${state.selectedSuggestion.title}`;
    });
  });

  document.querySelectorAll('[data-minutes]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-minutes]').forEach((item) => {
        item.classList.toggle('is-selected', item === button);
      });
      const minutes = Number(button.dataset.minutes);
      state.selectedSuggestion.duration = minutes * 60;
      state.selectedSuggestion.action = 'timer';
      selectedDurationLabel.textContent = `${minutes} 分钟`;
    });
  });

  startSuggestionButton.addEventListener('click', () => {
    if (state.selectedSuggestion.action === 'reflection') {
      navigate('reflection');
      return;
    }
    startTimer(state.selectedSuggestion.duration, state.selectedSuggestion.title);
  });

  pauseTimerButton.addEventListener('click', () => {
    if (state.timer.remaining <= 0) {
      startTimer(state.timer.total, state.selectedSuggestion.title);
      return;
    }

    state.timer.running = !state.timer.running;
    setPauseIcon(!state.timer.running);
    showToast(state.timer.running ? '继续计时' : '已暂停');
  });

  endTimerButton.addEventListener('click', () => {
    stopTimerInterval();
    state.timer.running = false;
    navigate('mood');
    showToast('可以记录这次调节后的感受');
  });

  voiceButton.addEventListener('click', () => {
    const listening = voiceButton.classList.toggle('is-listening');
    voiceButton.querySelector('span').textContent = listening ? '正在听…' : '按这里说话';

    if (listening) {
      window.setTimeout(() => {
        voiceButton.classList.remove('is-listening');
        voiceButton.querySelector('span').textContent = '按这里说话';
        showToast('已经把这段话保存为情境摘要');
      }, 1800);
    }
  });

  document.getElementById('organizeButton')?.addEventListener('click', () => {
    appendAssistantMessage('可以先只写三件事：必须今天做、明天再做、可以先放下。');
    showToast('已生成一个简单整理方式');
  });

  dismissAlertButton.addEventListener('click', () => {
    hideAbnormalAlert();
    showToast('提醒已收起');
  });

  alertSuggestionButton.addEventListener('click', () => {
    hideAbnormalAlert();
    navigate('suggestion');
  });

  document.querySelectorAll('.metric-card').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.classList.contains('is-attention')) {
        showAbnormalAlert();
        return;
      }
      const label = button.querySelector('small')?.textContent || '数据';
      showToast(`${label}处于当前个人正常范围`);
    });
  });

  document.querySelectorAll('.preference-chip').forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.getAttribute('aria-pressed') !== 'true';
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  });

  addInterestButton.addEventListener('click', () => {
    const interest = customInterest.value.trim();
    if (!interest) return;

    const button = document.createElement('button');
    button.className = 'preference-chip is-selected';
    button.type = 'button';
    button.dataset.interest = interest;
    button.setAttribute('aria-pressed', 'true');

    const icon = document.createElement('i');
    icon.dataset.lucide = 'sparkles';
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = interest;
    button.append(icon, label);

    button.addEventListener('click', () => {
      const selected = button.getAttribute('aria-pressed') !== 'true';
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    document.getElementById('interestGrid').append(button);
    customInterest.value = '';
    refreshIcons();
    showToast(`已添加兴趣：${interest}`);
  });

  profileName.addEventListener('input', () => {
    profileDisplayName.textContent = profileName.value.trim() ? `${profileName.value.trim()}，你好` : '完善你的偏好';
  });

  saveProfileButton.addEventListener('click', () => {
    const profile = collectProfile();
    if (!profile.interests.length) {
      showToast('请至少选择一项喜欢的活动');
      return;
    }

    state.profile = profile;
    try {
      window.localStorage.setItem('sunpath-profile', JSON.stringify(profile));
    } catch (error) {
      console.warn('Profile storage is unavailable in this preview.', error);
    }

    if (state.registrationMode) {
      finishOnboarding('注册成功，个性化设置已保存');
    } else {
      showToast('个性化信息已保存');
    }
  });

  reflectionVoiceButton.addEventListener('click', () => {
    const listening = reflectionVoiceButton.classList.toggle('is-listening');
    reflectionVoiceButton.querySelector('span').textContent = listening ? '正在听…' : '按这里说';
    if (listening) {
      window.setTimeout(() => {
        reflectionVoiceButton.classList.remove('is-listening');
        reflectionVoiceButton.querySelector('span').textContent = '按这里说';
        if (!reflectionText.value.trim()) reflectionText.value = '我担心明天的考试发挥不好。';
        showToast('语音已转成文字，可继续修改');
      }, 1500);
    }
  });

  saveReflectionButton.addEventListener('click', () => {
    const text = reflectionText.value.trim();
    if (!text) {
      showToast('请写下或说出最焦虑的一件事');
      return;
    }

    const userMessage = document.createElement('div');
    userMessage.className = 'message user-message';
    const userParagraph = document.createElement('p');
    userParagraph.textContent = text;
    userMessage.append(userParagraph);
    conversation.append(userMessage);
    appendAssistantMessage('我听到这件事对你很重要。我们可以先把它拆成“现在能做的一步”和“暂时不能控制的部分”。');
    reflectionText.value = '';
    navigate('chat');
    showToast('已保存到对话');
  });

  shareMethodButton.addEventListener('click', () => {
    const method = sharedMethodText.value.trim();
    if (!method) {
      showToast('请先写下你的有效方法');
      return;
    }

    const entry = {
      mood: sharedMethodMood.value,
      method,
      score: 80,
      duration: 600
    };
    state.sharedMethods.unshift(entry);
    try {
      window.localStorage.setItem('sunpath-shared-methods', JSON.stringify(state.sharedMethods));
    } catch (error) {
      console.warn('Shared method storage is unavailable.', error);
    }
    sharedMethodText.value = '';
    renderCommunitySuggestions();
    showToast('已匿名分享，将推荐给其他用户');
  });

  window.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'sunpath:navigate' && data.screen) {
      navigate(data.screen, { silent: true });
    }

    if (data.type === 'sunpath:theme' && validThemes.has(data.theme)) {
      root.dataset.theme = data.theme;
    }

    if (data.type === 'sunpath:shape' && validShapes.has(data.shape)) {
      root.dataset.shape = data.shape;
    }

    if (data.type === 'sunpath:complete-timer') {
      state.timer.remaining = 0;
      state.timer.running = false;
      stopTimerInterval();
      updateTimerDisplay();
    }

    if (data.type === 'sunpath:reset') {
      stopTimerInterval();
      state.previousScreens = [];
      state.homeAlertShown = false;
      hideAbnormalAlert();
      try {
        window.localStorage.removeItem('sunpath-onboarded');
      } catch (error) {
        console.warn('Onboarding storage is unavailable.', error);
      }
      navigate('welcome', { push: false, silent: true });
      showToast('演示已重置');
    }

    if (data.type === 'sunpath:show-alert') {
      showAbnormalAlert();
    }
  });

  window.addEventListener('keydown', (event) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    if (event.key === 'Escape') goBack();
    if (event.key === 'ArrowRight') {
      const order = ['home', 'chat', 'review', 'profile'];
      const index = order.indexOf(state.currentScreen);
      if (index >= 0) navigate(order[(index + 1) % order.length]);
    }
    if (event.key === 'ArrowLeft') {
      const order = ['home', 'chat', 'review', 'profile'];
      const index = order.indexOf(state.currentScreen);
      if (index >= 0) navigate(order[(index - 1 + order.length) % order.length]);
    }
  });

  window.SunPathDemo = {
    navigate,
    startTimer,
    showAlert: showAbnormalAlert,
    completeTimer() {
      state.timer.remaining = 0;
      state.timer.running = false;
      stopTimerInterval();
      updateTimerDisplay();
    },
    getState() {
      return {
        currentScreen: state.currentScreen,
        shape: root.dataset.shape,
        theme: root.dataset.theme,
        selectedMood: state.selectedMood,
        selectedContext: state.selectedContext,
        selectedSuggestion: { ...state.selectedSuggestion },
        timer: { ...state.timer, intervalId: undefined },
        profile: { ...state.profile, interests: [...state.profile.interests] },
        sharedMethods: state.sharedMethods.map((item) => ({ ...item })),
        alertOpen: abnormalAlert.classList.contains('is-visible'),
        homeAlertShown: state.homeAlertShown
      };
    }
  };

  loadProfile();
  loadSharedMethods();
  updateClock();
  window.setInterval(updateClock, 30000);
  updateTimerDisplay();
  refreshIcons();

  const skipWelcome = params.get('skipWelcome') === '1';
  let onboarded = false;
  try {
    onboarded = window.localStorage.getItem('sunpath-onboarded') === '1';
  } catch (error) {
    console.warn('Onboarding storage is unavailable.', error);
  }

  if (skipWelcome || onboarded) {
    navigate('home', { push: false, silent: true });
  }
})();
