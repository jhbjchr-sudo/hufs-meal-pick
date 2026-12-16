const RESTAURANTS = [
  { name: "파앤피하우스", walk: 6, category: "양식", price: 9800, priceText: "대표 메뉴 9,800원", menu: "파스타", solo: false, group: true },
  { name: "동경규동", walk: 4, category: "일식", price: 9400, priceText: "대표 메뉴 9,400원", menu: "규동", solo: true, group: true },
  { name: "오공김밥", walk: 6, category: "분식", price: 9000, priceText: "세트 메뉴 9,000원", menu: "세트 메뉴", solo: true, group: true },
  { name: "39돈까스", walk: 5, category: "분식", price: 8500, priceText: "대표 가격 8,500원", menu: "대표 메뉴명 미확인", solo: true, group: true },
  { name: "주먹밥이소", walk: 8, category: "한식", min: 5000, max: 6000, priceText: "평균 가격 5,000~6,000원", menu: "주먹밥", solo: true, group: null, takeout: true },
  { name: "밀플랜비", walk: 5, category: "기타", min: 7000, max: 8000, priceText: "평균 가격 7,000~8,000원", menu: "치킨 감자 부리또", solo: true, group: true },
  { name: "향미중식당", walk: 19, category: "중식", min: 10000, max: 10000, priceText: "평균 가격 10,000원", menu: "대표 메뉴명 미확인", solo: false, group: true },
  { name: "서브웨이", walk: 5, category: "기타", min: 6000, max: 7000, priceText: "평균 가격 6,000~7,000원", menu: "에그마요", solo: true, group: null },
  { name: "마루기", walk: 5, category: "일식", price: 12000, priceText: "대표 메뉴 12,000원", menu: "대표 메뉴명 미확인", solo: true, group: true },
  { name: "스시마츠리", walk: 7, category: "일식", plate: 1900, priceText: "접시당 1,900원", menu: "접시당 가격", solo: true, group: null }
];

const json = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  },
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: { "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS" }, body: "" };
  }
  if (event.httpMethod !== "POST") return json(405, { error: "POST 요청만 지원합니다." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(500, { error: "서버에 GEMINI_API_KEY 환경변수가 설정되지 않았어요." });

  let filters;
  try { filters = JSON.parse(event.body || "{}"); }
  catch { return json(400, { error: "요청 형식이 올바르지 않습니다." }); }

  const budget = Number(filters.budget ?? 8000);
  const maxWalk = Number(filters.walk ?? 20);
  const category = ["전체", "all", "", null, undefined].includes(filters.category) ? "all" : String(filters.category);
  const dining = ["all", "solo", "group", "takeout"].includes(filters.dining) ? filters.dining : "all";
  if (!Number.isFinite(budget) || !Number.isFinite(maxWalk) || budget < 0 || maxWalk < 0) {
    return json(400, { error: "예산 또는 도보 거리 값이 올바르지 않습니다." });
  }

  let candidates = RESTAURANTS.filter(r => !r.plate && r.walk <= maxWalk && (r.price ?? r.max) <= budget && (category === "all" || r.category === category));
  if (dining === "solo") candidates = candidates.filter(r => r.solo === true);
  if (dining === "group") candidates = candidates.filter(r => r.group === true);
  if (dining === "takeout") candidates = candidates.filter(r => r.takeout === true);

  const sushi = RESTAURANTS.find(r => r.plate);
  const sushiAllowed = sushi.walk <= maxWalk && budget >= sushi.plate &&
    (category === "all" || category === "일식") &&
    (dining === "all" || dining === "solo");
  const sushiOption = sushiAllowed
    ? { name: sushi.name, walk: sushi.walk, category: sushi.category, priceText: sushi.priceText, menu: sushi.menu, maxPlates: Math.floor(budget / sushi.plate), totalForMaxPlates: Math.floor(budget / sushi.plate) * sushi.plate, remaining: budget - Math.floor(budget / sushi.plate) * sushi.plate, note: "접시 수가 충분한 식사량인지는 확인되지 않음" }
    : null;

  if (candidates.length === 0 && !sushiOption) {
    return json(200, { recommendation: "선택한 조건에 맞는 식당을 찾지 못했어요. 예산이나 도보 거리를 조금 넓혀 다시 검색해 보세요." });
  }

  const sort = filters.sort === "walk" ? "거리순" : "가격순";
  candidates.sort((a, b) => filters.sort === "walk" ? a.walk - b.walk : (a.price ?? a.max) - (b.price ?? b.max));

  const prompt = `
너는 한국외국어대학교 서울캠퍼스 주변 식당 추천 서비스 '외대 한끼'의 AI 도우미야.
아래 제공된 식당 데이터만 근거로 한국어로 친근하고 간결하게 답해.
절대 식당, 메뉴, 가격, 거리, 영업시간, 리뷰를 지어내지 마.
후보에 없는 식당은 추천하지 마. 가격 범위는 최대값이 예산 이하인 경우에만 예산 내라고 말해.
접시당 가격 식당은 별도 선택지로 안내하고, 최대 접시 수와 합계를 정확히 표시하되 충분한 식사량이라고 단정하지 마.
후보가 여러 곳이면 가장 적합한 1곳을 우선 추천하고, 이유와 다른 선택지 1~2곳을 덧붙여.
가격/거리 정보가 제공된 그대로라는 점을 명확히 해. 확실하지 않은 정보는 미확인이라고 밝혀.
사용자 조건: 예산 ${budget.toLocaleString("ko-KR")}원 이하, 음식 종류 ${category === "all" ? "전체" : category}, 식사 유형 ${dining}, 도보 ${maxWalk}분 이내, 정렬 ${sort}.
일반 후보 데이터: ${JSON.stringify(candidates)}
접시당 가격 별도 선택지: ${JSON.stringify(sushiOption)}
답변은 3~6문장으로 작성해.`;

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 500 }
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload?.error?.message || `Gemini API 오류 (${response.status})`;
      return json(502, { error: message });
    }
    const recommendation = (payload?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
    if (!recommendation) return json(502, { error: "Gemini가 추천 문장을 반환하지 않았어요. 잠시 후 다시 시도해 주세요." });
    return json(200, { recommendation });
  } catch (error) {
    return json(500, { error: "Gemini 서버에 연결하지 못했어요. 네트워크 또는 배포 설정을 확인해 주세요." });
  }
};
