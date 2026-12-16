import './styles.css';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { boot } from './app.js';

boot();

async function setupNative() {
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
  } catch {
    /* web */
  }
}

setupNative();
