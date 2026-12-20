jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    requestPermission: jest.fn(() => Promise.resolve({authorizationStatus: 1})),
    createTriggerNotification: jest.fn(() => Promise.resolve('id')),
    cancelTriggerNotification: jest.fn(() => Promise.resolve()),
  },
  TriggerType: {TIMESTAMP: 0},
  RepeatFrequency: {DAILY: 3},
}));
