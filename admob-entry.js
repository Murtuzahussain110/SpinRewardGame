import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

const TEST_REWARDED_AD_UNIT = 'ca-app-pub-3940256099942544/5224354917';
let initialized = false;
let consentAllowsAds = false;

async function initializeAds() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    throw new Error('Rewarded ads are available in the Android app, not the browser preview.');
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
  consentAllowsAds = refreshed.canRequestAds;
  if (!consentAllowsAds) throw new Error('Ad consent is not ready yet.');
}

window.sqShowRewardAd = async () => {
  await initializeAds();
  await AdMob.prepareRewardVideoAd({
    adId: TEST_REWARDED_AD_UNIT,
    isTesting: true
  });
  const reward = await AdMob.showRewardVideoAd();
  if (reward && Number(reward.amount) > 0) {
    window.sqGrantAdCoins?.(50);
    return true;
  }
  return false;
};
