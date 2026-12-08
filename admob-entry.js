import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize
} from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

const TEST_REWARDED_AD_UNIT = 'ca-app-pub-3940256099942544/5224354917';
const TEST_INTERSTITIAL_AD_UNIT = 'ca-app-pub-3940256099942544/1033173712';
const TEST_BANNER_AD_UNIT = 'ca-app-pub-3940256099942544/6300978111';

let initialized = false;
let bannerVisible = false;
let interstitialBusy = false;

function describeAdError(error) {
  if (error && typeof error === 'object') {
    const parts = [error.message, error.code, error.cause?.message].filter(Boolean);
    if (parts.length) return parts.join(' | ').slice(0, 180);
  }
  return String(error || 'Unknown AdMob error').slice(0, 180);
}

async function initializeAds() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    throw new Error('Ads are available in the Android app, not the browser preview.');
  }
  try {
    // UMP consent must be collected before initializing/requesting ads.
    let consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      consent = await AdMob.showConsentForm();
    }
    if (!consent.canRequestAds) {
      throw new Error('Consent is not ready for ad requests. Check the published AdMob privacy message and try again.');
    }
    if (!initialized) {
      await AdMob.initialize();
      initialized = true;
    }
  } catch (error) {
    console.error('[Sugar Quest AdMob] Initialization/consent failed:', error);
    throw new Error('AdMob setup: ' + describeAdError(error));
  }
}

window.sqShowRewardAd = async () => {
  try {
    await initializeAds();
    await AdMob.prepareRewardVideoAd({ adId: TEST_REWARDED_AD_UNIT, isTesting: true });
    const reward = await AdMob.showRewardVideoAd();
    if (reward && Number(reward.amount) > 0) {
      window.sqGrantAdCoins?.(50);
      return true;
    }
    throw new Error('Video closed before reward was earned.');
  } catch (error) {
    console.error('[Sugar Quest AdMob] Rewarded ad failed:', error);
    throw new Error(describeAdError(error));
  }
};

window.sqShowHomeBanner = async () => {
  await initializeAds();
  if (bannerVisible) return true;
  await AdMob.showBanner({
    adId: TEST_BANNER_AD_UNIT,
    adSize: BannerAdSize.BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
    isTesting: true
  });
  bannerVisible = true;
  return true;
};

window.sqHideHomeBanner = async () => {
  if (!Capacitor.isNativePlatform() || !bannerVisible) return;
  await AdMob.hideBanner();
  bannerVisible = false;
};

window.sqShowLevelInterstitial = async () => {
  if (interstitialBusy) return false;
  interstitialBusy = true;
  try {
    await initializeAds();
    await AdMob.prepareInterstitial({ adId: TEST_INTERSTITIAL_AD_UNIT, isTesting: true });
    await AdMob.showInterstitial();
    return true;
  } finally {
    interstitialBusy = false;
  }
};
