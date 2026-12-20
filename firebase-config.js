// 구리네 러닝 설정 — 구리네 냉장고와 같은 Firebase 프로젝트(guri-fridge)와 로그인·가족 승인을 같이 씀
// 러닝 데이터는 Firestore households/guri-run (경로는 households/guri-run-route-기록ID)에 저장
// adminEmail 계정 = 문학(0번), 승인된 다른 계정 = 승현(1번)
window.GURI_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyAsrTshMmkd03k8B8x0ERbnI8ZwEUbEoUw',
    authDomain: 'guri-fridge.firebaseapp.com',
    projectId: 'guri-fridge',
    storageBucket: 'guri-fridge.firebasestorage.app',
    messagingSenderId: '442730545203',
    appId: '1:442730545203:web:9603b5f99f6cd7901ca346',
  },
  household: 'guri-run',
  adminEmail: 'ansgkr1208@gmail.com',
  names: ['문학', '승현'],
  home: { name: '아산', lat: 36.79, lon: 127.0 },
};
