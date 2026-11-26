/**
 * 音频管理（T053–T055）
 *
 * 统一管理音效与 BGM：静音开关持久化到 `mute`，前后台切换暂停/恢复，
 * 具体播放与音效池复用由平台适配层实现，核心逻辑不直接接触 tt / WebAudio。
 */

export const MUTE_KEY = 'mute';

/**
 * @param {import('../platform/adapter.js').PlatformAdapter} adapter
 * @param {{ muted?: boolean }} [opts]
 */
export function createAudioManager(adapter, { muted = false } = {}) {
  let isMuted = !!muted;
  adapter.setMute(isMuted);

  function setMuted(value) {
    isMuted = !!value;
    adapter.setMute(isMuted);
    adapter.setStorage(MUTE_KEY, isMuted ? '1' : '0');
    if (isMuted) adapter.stopMusic();
    return isMuted;
  }

  function toggle() {
    return setMuted(!isMuted);
  }

  return {
    get muted() {
      return isMuted;
    },
    setMuted,
    toggle,
    /** 播放一次性音效；静音时直接跳过 */
    play(name) {
      if (isMuted) return;
      adapter.playSound(name);
    },
    /** 开始循环 BGM；由页面流在进入游戏时调用 */
    startMusic() {
      if (isMuted) return;
      adapter.playMusic('bgm');
    },
    stopMusic() {
      adapter.stopMusic();
    },
    /** 切后台：停止 BGM，返回前台后由页面流决定是否恢复 */
    onHide() {
      adapter.stopMusic();
    },
    onShow() {},
  };
}
