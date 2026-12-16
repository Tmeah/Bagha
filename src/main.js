import './styles.css';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { boot, resume } from './app.js';

boot();

async function setupNative() {
  if (Capacitor.isNativePlatform()) {
    try {
      await CapacitorUpdater.notifyAppReady();
    } catch {
      /* ignore if updater unavailable */
    }
  }
  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#F3F7F1' });
  } catch {
    /* web */
  }
  try {
    await SplashScreen.hide();
  } catch {
    /* web */
  }
  try {
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back();
    });
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) resume();
    });
  } catch {
    /* web */
  }
}

setupNative();
