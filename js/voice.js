(function (global) {
  'use strict';

  const SpeechRecognition =
    global.SpeechRecognition || global.webkitSpeechRecognition || null;

  let activeRecognition = null;
  let activeStopCb = null;

  function langToBcp47(courseOrUiLang) {
    const val = String(courseOrUiLang || '').toLowerCase();
    if (val.startsWith('fr')) return 'fr-FR';
    if (val.startsWith('es')) return 'es-ES';
    if (val.startsWith('de')) return 'de-DE';
    return 'en-US';
  }

  function isTtsSupported() {
    return 'speechSynthesis' in global && typeof global.SpeechSynthesisUtterance === 'function';
  }

  function isSttSupported() {
    return Boolean(SpeechRecognition);
  }

  function stopSpeaking() {
    if (!isTtsSupported()) return;
    try {
      global.speechSynthesis.cancel();
    } catch (_) {
      // Ignore
    }
  }

  function speak(text, langHint, rate = 1, onStateChange) {
    if (!isTtsSupported() || !text) return false;
    stopSpeaking();

    const utter = new global.SpeechSynthesisUtterance(String(text));
    const bcp47 = langToBcp47(langHint);
    utter.lang = bcp47;
    utter.rate = Number(rate) || 1;

    try {
      const voices = global.speechSynthesis.getVoices() || [];
      const prefix = bcp47.slice(0, 2);
      const match =
        voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (match) utter.voice = match;
    } catch (_) {
      // Ignore voice selection errors
    }

    utter.onstart = () => onStateChange && onStateChange(true);
    utter.onend = () => onStateChange && onStateChange(false);
    utter.onerror = () => onStateChange && onStateChange(false);

    global.speechSynthesis.speak(utter);
    return true;
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch (_) {
        // Ignore
      }
      activeRecognition = null;
    }
    if (activeStopCb) {
      activeStopCb();
      activeStopCb = null;
    }
  }

  function startDictation({ langHint, onTranscript, onStart, onStop, onError }) {
    if (!isSttSupported()) {
      if (onError) onError('unsupported');
      return false;
    }

    if (activeRecognition) {
      stopListening();
      return false;
    }

    const rec = new SpeechRecognition();
    rec.lang = langToBcp47(langHint);
    rec.continuous = true;
    rec.interimResults = true;

    activeRecognition = rec;
    activeStopCb = onStop || null;

    let finalBuffer = '';

    rec.onstart = () => {
      if (onStart) onStart();
    };

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalBuffer += (finalBuffer ? ' ' : '') + chunk.trim();
        } else {
          interim += chunk;
        }
      }
      if (onTranscript) onTranscript(finalBuffer, interim.trim());
    };

    rec.onerror = (event) => {
      if (onError) onError(event.error || 'error');
      stopListening();
    };

    rec.onend = () => {
      activeRecognition = null;
      if (activeStopCb) {
        const cb = activeStopCb;
        activeStopCb = null;
        cb();
      }
    };

    try {
      rec.start();
      return true;
    } catch (_) {
      activeRecognition = null;
      activeStopCb = null;
      if (onError) onError('start_failed');
      return false;
    }
  }

  global.SB_VOICE = {
    isTtsSupported,
    isSttSupported,
    speak,
    stopSpeaking,
    startDictation,
    stopListening
  };
})(window);
