(() => {
  const previewParams = new URLSearchParams(window.location.search);
  const skipWelcome = previewParams.get('skipWelcome') === '1';
  const frame = document.getElementById('watchFrame');
  const device = document.getElementById('device');
  const deviceName = document.getElementById('deviceName');
  const deviceDimension = document.getElementById('deviceDimension');
  const stageLabel = document.getElementById('stageLabel');
  const currentScreenLabel = document.getElementById('currentScreenLabel');

  const presets = {
    'small-rect': {
      name: 'OPPO Watch 42 mm',
      width: 372,
      height: 430,
      shape: 'rect',
      radius: '62px'
    },
    'large-rect': {
      name: 'OPPO Watch 46 mm',
      width: 464,
      height: 466,
      shape: 'rect',
      radius: '72px'
    },
    round: {
      name: 'OPPO Watch 圆表',
      width: 466,
      height: 466,
      shape: 'round',
      radius: '50%'
    }
  };

  const screenLabels = {
    welcome: '注册与登录开始页',
    login: '账号登录',
    home: '状态概览',
    chat: '轻量对话',
    mood: '一键情绪记录',
    suggestion: '分层调节建议',
    reflection: '焦虑事件文字或语音输入',
    timer: '呼吸与活动计时',
    review: '情绪轨迹复盘',
    profile: '我的与个性化偏好'
  };

  const state = {
    preset: 'small-rect',
    theme: 'dark',
    screen: 'home'
  };

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          width: 16,
          height: 16,
          'stroke-width': 2
        }
      });
    }
  }

  function postToWatch(message) {
    frame.contentWindow?.postMessage(message, '*');
  }

  function updateFrame() {
    const preset = presets[state.preset];
    const skipParam = skipWelcome ? '&skipWelcome=1' : '';
    frame.src = `./watch/index.html?shape=${preset.shape}&theme=${state.theme}${skipParam}`;
  }

  function updatePreset(presetKey) {
    state.preset = presetKey;
    const preset = presets[presetKey];

    document.querySelectorAll('[data-preset]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.preset === presetKey);
    });

    device.style.setProperty('--device-width', `${preset.width}px`);
    device.style.setProperty('--device-height', `${preset.height}px`);
    device.style.setProperty('--device-radius', preset.radius);
    device.classList.toggle('device--round', preset.shape === 'round');

    deviceName.textContent = preset.name;
    deviceDimension.textContent = `${preset.width} × ${preset.height}`;
    updateStageLabel();
    updateFrame();
  }

  function updateTheme(theme) {
    state.theme = theme;

    document.querySelectorAll('[data-theme]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.theme === theme);
    });

    updateStageLabel();
    postToWatch({ type: 'sunpath:theme', theme });
  }

  function updateStageLabel() {
    const preset = presets[state.preset];
    const size = preset.shape === 'round' ? '圆表' : preset.width > 400 ? '46 mm' : '42 mm';
    stageLabel.textContent = `${size} · ${state.theme === 'dark' ? '深色' : '浅色'}`;
  }

  function navigateWatch(screen) {
    state.screen = screen;
    currentScreenLabel.textContent = screenLabels[screen] || screen;
    postToWatch({ type: 'sunpath:navigate', screen });
  }

  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => updatePreset(button.dataset.preset));
  });

  document.querySelectorAll('[data-theme]').forEach((button) => {
    button.addEventListener('click', () => updateTheme(button.dataset.theme));
  });

  document.querySelectorAll('[data-screen]').forEach((button) => {
    button.addEventListener('click', () => navigateWatch(button.dataset.screen));
  });

  document.getElementById('completeTimerButton').addEventListener('click', () => {
    navigateWatch('timer');
    postToWatch({ type: 'sunpath:complete-timer' });
  });

  document.getElementById('resetButton').addEventListener('click', () => {
    state.screen = 'home';
    currentScreenLabel.textContent = screenLabels.home;
    postToWatch({ type: 'sunpath:reset' });
  });

  window.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'sunpath:navigate') {
      state.screen = data.screen;
      currentScreenLabel.textContent = screenLabels[data.screen] || data.screen;
    }
    if (data.type === 'sunpath:timer-complete') {
      currentScreenLabel.textContent = '计时完成';
    }
  });

  frame.addEventListener('load', () => {
    postToWatch({ type: 'sunpath:theme', theme: state.theme });
  });

  updatePreset(state.preset);
  updateTheme(state.theme);
  refreshIcons();
})();
