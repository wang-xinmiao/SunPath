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
  const coreSuggestions = document.getElementById('coreSuggestions');
  const contextOptions = document.getElementById('contextOptions');
  const alertRecommendations = document.getElementById('alertRecommendations');
  const alertTitle = document.getElementById('alertTitle');
  const alertDescription = document.getElementById('alertDescription');
  const alertAdviceTitle = document.getElementById('alertAdviceTitle');
  const alertAdviceText = document.getElementById('alertAdviceText');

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
      gender: 'female',
      interests: [],
      personalization: true,
      cycle: true,
      analytics: false
    },
    context: {
      event: 'unknown',
      location: 'unknown',
      movement: 'unknown',
      source: 'none'
    },
    learning: {
      global: {},
      byState: {},
      history: []
    },
    alertBatch: 0,
    lastRecommendationKeys: [],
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
    renderAlertContent();
    abnormalAlert.classList.add('is-visible');
    abnormalAlert.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => dismissAlertButton.focus(), 80);
  }

  function hideAbnormalAlert() {
    abnormalAlert.classList.remove('is-visible');
    abnormalAlert.setAttribute('aria-hidden', 'true');
  }

  function appendUserMessage(text) {
    const message = document.createElement('div');
    message.className = 'message user-message';
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    message.append(paragraph);
    conversation.append(message);
    conversation.scrollTop = conversation.scrollHeight;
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

  function isMethodAllowed(item) {
    const text = `${item.method} ${item.mood}`;
    if (state.context.movement === 'seated' && /走|跑|散步|户外|操场/.test(text)) return false;
    if (state.context.event === 'sleep' && /咖啡|剧烈|兴奋/.test(text)) return false;
    return true;
  }

  function renderCommunitySuggestions() {
    communitySuggestions.replaceChildren();
    const visibleMethods = state.sharedMethods.filter(isMethodAllowed);
    visibleMethods.slice(0, 2).forEach((item) => {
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
          action: 'timer',
          methodKey: 'shared'
        };
        selectedDurationLabel.textContent = `${Math.round(state.selectedSuggestion.duration / 60)} 分钟`;
        durationPicker.hidden = false;
        startSuggestionButton.querySelector('span').textContent = `开始${item.method}`;
        showToast('已选择用户经验方法');
      });

      communitySuggestions.append(button);
    });
    communityCount.textContent = `${visibleMethods.length} 条`;
    refreshIcons();
  }

  function getScenarioLabel() {
    if (state.context.location === 'library' || (state.context.event === 'study' && state.context.movement === 'seated')) return '图书馆备考';
    if (state.context.location === 'dorm') return '宿舍';
    if (state.context.movement === 'walk') return '方便走动';
    if (state.context.event === 'relation') return '关系困扰';
    if (state.context.event === 'sleep') return '睡眠问题';
    return '当前场景未知';
  }

  function renderAlertRecommendations() {
    alertRecommendations.replaceChildren();
    const items = rankRecommendations(3, state.alertBatch * 3);
    state.lastRecommendationKeys = items.map((item) => item.key);

    items.forEach((item) => {
      const button = document.createElement('button');
      button.className = 'alert-recommendation';
      button.type = 'button';
      button.dataset.action = item.action || 'timer';
      button.dataset.duration = String(item.duration || 0);
      button.dataset.title = item.title;
      button.dataset.methodKey = item.key;

      const icon = document.createElement('i');
      icon.dataset.lucide = item.icon || 'sparkles';
      icon.setAttribute('aria-hidden', 'true');

      const title = document.createElement('strong');
      title.textContent = item.title;

      const meta = document.createElement('span');
      meta.textContent = item.source;

      button.append(icon, title, meta);
      button.addEventListener('click', () => {
        recordMethodSelection(item.key);
        hideAbnormalAlert();
        if (button.dataset.action === 'reflection') {
          navigate('reflection');
        } else if (button.dataset.action === 'chat') {
          navigate('chat');
        } else {
          startTimer(Number(button.dataset.duration), button.dataset.title);
        }
      });
      alertRecommendations.append(button);
    });
    refreshIcons();
  }

  function renderAlertContent() {
    const contextKnown = state.context.source !== 'none';
    renderAlertRecommendations();
    alertSuggestionButton.hidden = false;
    alertSuggestionButton.querySelector('span').textContent = '换一批';

    if (!contextKnown) {
      alertTitle.textContent = '检测到生理异常';
      alertDescription.textContent = '还没有额外情境，先按你的历史偏好和常用方法推荐。';
      alertAdviceTitle.textContent = '自动学习中';
      alertAdviceText.textContent = '每次选择都会完善你的个人偏好，不需要现在填写问卷。';
      return;
    }

    if (state.context.event === 'study' && state.context.movement === 'seated') {
      alertTitle.textContent = '可能是备考累积压力';
      alertDescription.textContent = '结合备考和不离座情境，更像持续专注后的恢复不足。';
      alertAdviceTitle.textContent = '可行性判断';
      alertAdviceText.textContent = '已排除外出散步，优先推荐不离座的方法。';
    } else if (state.context.event === 'relation') {
      alertTitle.textContent = '可能是关系事件带来的情绪波动';
      alertDescription.textContent = '结合近期关系困扰，先承接情绪，不必马上解决全部问题。';
      alertAdviceTitle.textContent = '个性化推荐';
      alertAdviceText.textContent = '优先展示你过去更愿意选择的方法。';
    } else if (state.context.event === 'sleep') {
      alertTitle.textContent = '可能与睡眠不足有关';
      alertDescription.textContent = '结合睡眠问题，当前更像疲劳叠加恢复不足。';
      alertAdviceTitle.textContent = '可行性判断';
      alertAdviceText.textContent = '已排除手机、跑步等高刺激方法。';
    } else if (state.context.movement === 'walk') {
      alertTitle.textContent = '可能处于紧张与恢复不足';
      alertDescription.textContent = '结合你当前方便走动，短时活动是可行的。';
      alertAdviceTitle.textContent = '个性化推荐';
      alertAdviceText.textContent = '会优先展示你曾经接受过的活动。';
    } else {
      alertTitle.textContent = '可能处于紧张与恢复不足';
      alertDescription.textContent = `结合“${getScenarioLabel()}”，已排除不适合当前场景的动作。`;
      alertAdviceTitle.textContent = '个性化推荐';
      alertAdviceText.textContent = '下面会优先展示你更可能接受的方法。';
    }
  }

  function createSuggestionButton(item, selected = false) {
    const button = document.createElement('button');
    button.className = `suggestion-card${selected ? ' is-selected' : ''}`;
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(selected));
    button.dataset.title = item.title;
    button.dataset.duration = String(item.duration || 0);
    button.dataset.action = item.action || 'timer';
    button.dataset.methodKey = item.methodKey || item.key || '';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'suggestion-icon';
    const icon = document.createElement('i');
    icon.dataset.lucide = item.icon || 'sparkles';
    icon.setAttribute('aria-hidden', 'true');
    iconWrap.append(icon);

    const copy = document.createElement('span');
    copy.className = 'suggestion-copy';
    const title = document.createElement('strong');
    title.textContent = item.title;
    const detail = document.createElement('small');
    detail.textContent = item.detail;
    copy.append(title, detail);

    const duration = document.createElement('span');
    duration.className = 'duration';
    duration.textContent = item.action === 'reflection' ? '文字 / 语音' : item.action === 'chat' ? '点选补充' : `${Math.round((item.duration || 60) / 60)} 分钟`;

    button.append(iconWrap, copy, duration);
    return button;
  }

  function getMethodLibrary() {
    return [
      { key: 'breathing', title: '2 分钟呼吸', detail: '不离座，降低紧绷', duration: 120, icon: 'wind', action: 'timer', popularity: 98, tags: ['冥想'] },
      { key: 'music', title: '听喜欢的歌', detail: '放松 5 分钟', duration: 300, icon: 'headphones', action: 'timer', popularity: 92, tags: ['听音乐'] },
      { key: 'phone', title: '轻松看 5 分钟', detail: '短暂转移注意力', duration: 300, icon: 'smartphone', action: 'timer', popularity: 84, tags: [] },
      { key: 'walk', title: '慢走 5 分钟', detail: '保持轻松步调', duration: 300, icon: 'footprints', action: 'timer', popularity: 80, tags: ['散步'] },
      { key: 'stretch', title: '肩颈拉伸', detail: '缓解久坐僵硬', duration: 120, icon: 'person-standing', action: 'timer', popularity: 76, tags: ['拉伸'] },
      { key: 'write', title: '写下最焦虑的事', detail: '文字或语音输入', action: 'reflection', icon: 'notebook-pen', popularity: 72, tags: ['写日记'] },
      { key: 'rest', title: '闭眼休息 5 分钟', detail: '降低屏幕刺激', duration: 300, icon: 'moon-star', action: 'timer', popularity: 70, tags: [] },
      { key: 'meditation', title: '冥想 5 分钟', detail: '把注意力带回呼吸', duration: 300, icon: 'brain', action: 'timer', popularity: 68, tags: ['冥想'] },
      { key: 'reach_out', title: '联系信任的人', detail: '选择短句模板', action: 'chat', icon: 'messages-square', popularity: 64, tags: ['和朋友聊'] },
      { key: 'run', title: '慢跑 10 分钟', detail: '适合能够活动时', duration: 600, icon: 'person-standing', action: 'timer', popularity: 58, tags: ['跑步'] },
      { key: 'sing', title: '唱一首喜欢的歌', detail: '释放情绪', duration: 300, icon: 'mic-2', action: 'timer', popularity: 56, tags: ['唱歌'] }
    ];
  }

  function getStateLearningKey() {
    const event = state.context.event === 'unknown' ? 'any' : state.context.event;
    const movement = state.context.movement === 'unknown' ? 'any' : state.context.movement;
    return `${event}_${movement}_high_stress`;
  }

  function isMethodFeasible(item) {
    const text = `${item.title} ${item.detail}`;
    if (state.context.movement === 'seated' && /走|跑|散步|操场/.test(text)) return false;
    if (state.context.location === 'library' && /唱|喊/.test(text)) return false;
    if (state.context.event === 'sleep' && /手机|跑|唱|兴奋/.test(text)) return false;
    return true;
  }

  function rankRecommendations(count = 3, offset = 0) {
    const stateKey = getStateLearningKey();
    const personalGlobal = state.learning.global || {};
    const personalState = (state.learning.byState || {})[stateKey] || {};

    const ranked = getMethodLibrary()
      .filter(isMethodFeasible)
      .map((item) => {
        const profileBoost = item.tags.some((tag) => state.profile.interests.includes(tag)) ? 4 : 0;
        const globalScore = Number(personalGlobal[item.key] || 0) * 2.2;
        const stateScore = Number(personalState[item.key] || 0) * 3.2;
        const score = item.popularity / 20 + profileBoost + globalScore + stateScore;
        return {
          ...item,
          score,
          source: stateScore > 0 ? '当前状态偏好' : profileBoost > 0 ? '你的偏好' : '常用方法'
        };
      })
      .sort((a, b) => b.score - a.score || b.popularity - a.popularity);

    if (!ranked.length) return [];
    if (offset > 0) {
      const rotated = [];
      for (let index = 0; index < Math.min(count, ranked.length); index += 1) {
        rotated.push(ranked[(offset + index) % ranked.length]);
      }
      return rotated;
    }

    const result = ranked.slice(0, Math.min(2, count));
    if (count >= 3 && ranked.length >= 3) {
      const recentKeys = new Set(state.learning.history.slice(0, 4).map((entry) => entry.methodKey));
      const chosenKeys = new Set(result.map((item) => item.key));
      const exploration = ranked.find((item, index) => index >= 2 && !chosenKeys.has(item.key) && !recentKeys.has(item.key))
        || ranked.find((item) => !chosenKeys.has(item.key))
        || ranked[2];
      result.push(exploration);
    }
    return result;
  }

  function getSuggestionTemplates() {
    const adaptive = rankRecommendations(2, state.alertBatch * 2);
    const reflection = getMethodLibrary().find((item) => item.key === 'write');
    const items = reflection ? [...adaptive, reflection] : rankRecommendations(3, state.alertBatch * 3);
    return items.map((item) => ({
      ...item,
      methodKey: item.key
    }));
  }

  function saveLearning() {
    try {
      window.localStorage.setItem('sunpath-learning', JSON.stringify(state.learning));
    } catch (error) {
      console.warn('Learning storage is unavailable.', error);
    }
  }

  function recordMethodSelection(methodKey) {
    if (!methodKey) return;
    const stateKey = getStateLearningKey();
    state.learning.global[methodKey] = Number(state.learning.global[methodKey] || 0) + 1;
    state.learning.byState[stateKey] ||= {};
    state.learning.byState[stateKey][methodKey] = Number(state.learning.byState[stateKey][methodKey] || 0) + 1;
    state.learning.history.unshift({
      methodKey,
      stateKey,
      context: { ...state.context },
      acceptedAt: new Date().toISOString()
    });
    state.learning.history = state.learning.history.slice(0, 30);
    saveLearning();
  }

  function recordWeakRejection(methodKeys) {
    const stateKey = getStateLearningKey();
    methodKeys.forEach((methodKey) => {
      if (!methodKey) return;
      state.learning.global[methodKey] = Math.max(0, Number(state.learning.global[methodKey] || 0) - 0.15);
      state.learning.byState[stateKey] ||= {};
      state.learning.byState[stateKey][methodKey] = Math.max(
        0,
        Number(state.learning.byState[stateKey][methodKey] || 0) - 0.2
      );
    });
    saveLearning();
  }

  function loadLearning() {
    try {
      const saved = JSON.parse(window.localStorage.getItem('sunpath-learning') || 'null');
      if (saved && typeof saved === 'object') {
        state.learning = {
          global: saved.global || {},
          byState: saved.byState || {},
          history: Array.isArray(saved.history) ? saved.history : []
        };
      }
    } catch (error) {
      console.warn('Learning storage is unavailable.', error);
    }
  }

  function renderSuggestions() {
    coreSuggestions.replaceChildren();
    getSuggestionTemplates().forEach((item, index) => {
      coreSuggestions.append(createSuggestionButton(item, index === 0));
    });

    const first = getSuggestionTemplates()[0];
    state.selectedSuggestion = {
      title: first.title,
      duration: first.duration || 0,
      action: first.action || 'timer',
      methodKey: first.methodKey || first.key || ''
    };
    durationPicker.hidden = state.selectedSuggestion.action !== 'timer';
    selectedDurationLabel.textContent = `${Math.round((state.selectedSuggestion.duration || 60) / 60)} 分钟`;
    startSuggestionButton.querySelector('span').textContent = state.selectedSuggestion.action === 'reflection'
      ? '开始写下最焦虑的事'
      : state.selectedSuggestion.action === 'chat'
        ? '去补充当前情况'
        : `开始${state.selectedSuggestion.title}`;
    refreshIcons();
    renderCommunitySuggestions();
  }

  function inferContextFromText(text) {
    const value = text.toLowerCase();
    const patch = { source: 'conversation' };

    if (/考试|备考|复习|论文|学习|背书|自习|图书馆/.test(value)) patch.event = 'study';
    if (/室友|朋友|吵架|分手|恋爱|家人|家里|关系/.test(value)) patch.event = 'relation';
    if (/失眠|睡不着|熬夜|睡眠|很困/.test(value)) patch.event = 'sleep';
    if (/图书馆|自习室/.test(value)) {
      patch.location = 'library';
      patch.movement = 'seated';
    }
    if (/宿舍/.test(value)) {
      patch.location = 'dorm';
      patch.movement = 'seated';
    }
    if (/操场|外面|户外|散步|走路|走走/.test(value)) {
      patch.location = 'outdoor';
      patch.movement = 'walk';
    }
    if (/不能走|离不开|不方便走|坐着|不离座/.test(value)) patch.movement = 'seated';

    return patch;
  }

  function applyContext(patch, options = {}) {
    const { silent = false } = options;
    state.context = { ...state.context, ...patch };

    document.querySelectorAll('[data-context-location], [data-context-event]').forEach((button) => {
      const selected = (button.dataset.contextLocation && button.dataset.contextLocation === state.context.location)
        || (button.dataset.contextEvent && button.dataset.contextEvent === state.context.event);
      button.classList.toggle('is-selected', Boolean(selected));
    });

    renderAlertContent();
    renderSuggestions();

    if (state.context.source !== 'none' && !state.homeAlertShown) {
      window.setTimeout(() => {
        if (!state.homeAlertShown) showAbnormalAlert();
      }, 650);
    }

    if (!silent) {
      appendAssistantMessage(state.context.movement === 'seated'
        ? `已记住：${getScenarioLabel()}。不会推荐需要外出的活动。`
        : `已记住：${getScenarioLabel()}。建议已调整。`);
    }
  }

  function analyzeConversationText(text, options = {}) {
    const { appendUser = true } = options;
    const trimmed = text.trim();
    if (!trimmed) return;

    if (appendUser) appendUserMessage(trimmed);
    const patch = inferContextFromText(trimmed);
    const hasSignal = Object.keys(patch).some((key) => key !== 'source');
    applyContext(patch, { silent: true });

    if (!hasSignal) {
      appendAssistantMessage('我还需要一点场景。点下面的选项就可以。');
    } else if (state.context.event === 'study' && state.context.movement === 'seated') {
      appendAssistantMessage('更像备考累积压力。当前建议会避开外出散步。');
    } else if (state.context.event === 'relation') {
      appendAssistantMessage('更像关系事件带来的情绪波动。先承接情绪。');
    } else if (state.context.event === 'sleep') {
      appendAssistantMessage('更像睡眠不足叠加疲劳。先降低刺激。');
    } else {
      appendAssistantMessage('已根据你的场景调整建议。');
    }
  }

  function startConversationRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      window.setTimeout(() => {
        voiceButton.classList.remove('is-listening');
        voiceButton.querySelector('span').textContent = '按这里说话';
        analyzeConversationText('我在图书馆备考，不方便出去走动。');
        showToast('演示语音已分析');
      }, 1100);
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      analyzeConversationText(transcript);
    };

    recognition.onerror = () => {
      showToast('没有识别到语音，可点选下面的场景');
    };

    recognition.onend = () => {
      voiceButton.classList.remove('is-listening');
      voiceButton.querySelector('span').textContent = '按这里说话';
    };

    recognition.start();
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
        if (state.currentScreen !== 'home' || state.homeAlertShown) return;
        showAbnormalAlert();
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

  coreSuggestions.addEventListener('click', (event) => {
    const button = event.target.closest('.suggestion-card');
    if (!button) return;

    coreSuggestions.querySelectorAll('.suggestion-card').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-checked', String(selected));
    });

    const action = button.dataset.action || 'timer';
    state.selectedSuggestion = {
      title: button.dataset.title,
      duration: action === 'reflection' || action === 'chat' ? 0 : Number(button.dataset.duration || 300),
      action,
      methodKey: button.dataset.methodKey || ''
    };

    durationPicker.hidden = action !== 'timer';
    startSuggestionButton.querySelector('span').textContent = action === 'reflection'
      ? '开始写下最焦虑的事'
      : action === 'chat'
        ? '去补充当前情况'
        : `开始${state.selectedSuggestion.title}`;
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
    if (state.selectedSuggestion.methodKey && state.selectedSuggestion.methodKey !== 'shared') {
      recordMethodSelection(state.selectedSuggestion.methodKey);
    }
    if (state.selectedSuggestion.action === 'reflection') {
      navigate('reflection');
      return;
    }
    if (state.selectedSuggestion.action === 'chat') {
      navigate('chat');
      showToast('点选场景或用语音补充');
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
    if (listening) startConversationRecognition();
  });

  document.querySelectorAll('[data-context-location], [data-context-event]').forEach((button) => {
    button.addEventListener('click', () => {
      const patch = { source: button.closest('#alertContextOptions') ? 'alert' : 'conversation' };
      if (button.dataset.contextLocation) patch.location = button.dataset.contextLocation;
      if (button.dataset.contextMovement) patch.movement = button.dataset.contextMovement;
      if (button.dataset.contextEvent) patch.event = button.dataset.contextEvent;

      applyContext(patch, { silent: true });
      appendAssistantMessage(state.context.movement === 'seated'
        ? `已记住：${getScenarioLabel()}。不会推荐需要外出的活动。`
        : `已记住：${getScenarioLabel()}。建议已调整。`);
    });
  });

  document.getElementById('organizeButton')?.addEventListener('click', () => {
    appendAssistantMessage('可以先只写三件事：必须今天做、明天再做、可以先放下。');
    showToast('已生成一个简单整理方式');
  });

  dismissAlertButton.addEventListener('click', () => {
    recordWeakRejection(state.lastRecommendationKeys);
    hideAbnormalAlert();
    showToast('已记录这次没有采纳');
  });

  alertSuggestionButton.addEventListener('click', () => {
    recordWeakRejection(state.lastRecommendationKeys);
    state.alertBatch = (state.alertBatch + 1) % 4;
    renderAlertContent();
    showToast('已换一批，并记录这次不采纳');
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
        context: { ...state.context },
        learning: JSON.parse(JSON.stringify(state.learning)),
        sharedMethods: state.sharedMethods.map((item) => ({ ...item })),
        alertOpen: abnormalAlert.classList.contains('is-visible'),
        homeAlertShown: state.homeAlertShown
      };
    }
  };

  loadProfile();
  loadLearning();
  loadSharedMethods();
  renderAlertContent();
  renderSuggestions();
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
