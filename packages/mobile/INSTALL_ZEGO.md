# ZegoCloud SDK Installation

## Run these commands:

```bash
cd packages/mobile

# Install ZegoCloud SDK
npm install @zegocloud/zego-uikit-prebuilt-call-rn
npm install @zegocloud/zego-uikit-rn

# Required peer dependencies
npm install @react-native-community/netinfo
npm install react-native-sound
npm install react-native-svg

# iOS only (if building for iOS)
cd ios && pod install && cd ..
```

## After installation, continue with the integration
