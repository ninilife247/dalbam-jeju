// 개발용. config.js로 복사한다. 브라우저에는 인증키를 넣지 않는다.
window.DALBAM_AI_CONFIG = {
  enabled: false,
  endpoint: '',
  timeoutMs: 8000,
  features: { mood: false, chat: false },
  // 정규식이 아닌 문자열. 공백을 제외한 부분 일치로 검사한다.
  blockedPatterns: ['가격', '재고', '할인', '특가', '무료', '쿠폰', '최고', '무조건']
}
