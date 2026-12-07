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

async function initializeAds() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    throw new Error('Ads are available in the Android app, not the browser preview.');
  }
  if (!initialized) {
    await AdMob.initialize();
    initialized = true;
  }
  const consent = await AdMob.requestConsentInfo();
  if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
    await AdMob.showConsentForm();
  }
  const refreshed = await AdMob.requestConsentInfo();
  if (!refreshed.canRequestAds) throw new Error('Ad consent is not ready yet.');
}

window.sqShowRewardAd = async () => {
  await initializeAds();
  await AdMob.prepareRewardVideoAd({ adId: TEST_REWARDED_AD_UNIT, isTesting: true });
  const reward = await AdMob.showRewardVideoAd();
  if (reward && Number(reward.amount) > 0) {
    window.sqGrantAdCoins?.(50);
    return true;
  }
  return false;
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
