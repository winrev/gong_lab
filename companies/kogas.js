
/*
 * 한국가스공사 2026년 하반기 일반직 신입 채용
 * 서류전형 전용 계산 모듈
 *
 * 사무: 어학 80 + 공통 자격증 20
 * 기술: 어학 60 + 공통 자격증 20 + 직무 자격증 20
 *
 * 사용법:
 * KOGAS.calculate({ ... })
 */

window.KOGAS = (() => {
  const round2 = value =>
    Math.round((value + Number.EPSILON) * 100) / 100;

  // ------------------------------------------
  // 1. 어학 환산표
  // 모든 어학점수는 TOEIC 환산점수로 통일
  // ------------------------------------------

  const tepsTable = `
558-600:990,526-557:985,504-525:980,486-503:975,
471-485:970,458-470:965,446-457:960,437-445:955,
428-436:950,420-427:945,412-419:940,406-411:935,
400-405:930,394-399:925,389-393:920,384-388:915,
379-383:910,375-378:905,370-374:900,366-369:895,
362-365:890,359-361:885,355-358:880,352-354:875,
348-351:870,345-347:865,342-344:860,339-341:855,
336-338:850,333-335:845,330-332:840,327-329:835,
324-326:830,322-323:825,319-321:820,316-318:815,
314-315:810,311-313:805,309-310:800,306-308:795,
304-305:790,301-303:785,299-300:780,297-298:775,
294-296:770,292-293:765,290-291:760,288-289:755,
285-287:750,283-284:745,281-282:740,279-280:735,
277-278:730,274-276:725,272-273:720,270-271:715,
268-269:710,266-267:705,264-265:700,262-263:695,
260-261:690,258-259:685,256-257:680,254-255:675,
252-253:670,250-251:665,248-249:660,247:655,
245-246:650,243-244:645,241-242:640,239-240:635,
237-238:630,236:625,234-235:620,232-233:615,
230-231:610,229:605,227-228:600,225-226:595,
224:590,222-223:585,220-221:580,219:575,
217-218:570,215-216:565,214:560,212-213:555,
211:550,209-210:545,208:540,206-207:535,
204-205:530,203:525,201-202:520,200:515,
198-199:510,197:505,195-196:500
`;

  const tepsSpeakingTable = `
86-99:990,85:987.5,84:985,83:982.5,82:980,
81:975,80:972.5,79:970,78:966.7,77:962.5,
76:957.5,75:953.8,74:950,73:945,72:938.3,
71:933.3,70:927.5,69:920,68:913.3,67:903.8,
66:895,65:883.8,64:875,63:865,62:855,
61:845,60:836.3,59:825.8,58:813.6,57:798.8,
56:787,55:773.3,54:758.3,53:744,52:730,
51:716.7,50:702,49:688,48:672.5,47:660,
46:646.3,45:636.3,44:623
`;

  function parseRangeTable(source) {
    const result = [];

    source.split(",").forEach(item => {
      const [range, value] = item.trim().split(":");
      if (!range || !value) return;

      const parts = range.split("-").map(Number);

      result.push({
        min: parts[0],
        max: parts.length === 1 ? parts[0] : parts[1],
        toeic: Number(value)
      });
    });

    return result;
  }

  const tepsRanges = parseRangeTable(tepsTable);
  const tepsSpeakingRanges = parseRangeTable(tepsSpeakingTable);

  const gradeLanguage = {
    TOEIC_S: {
      AH: 990,
      AM: 955,
      AL: 920,
      IH: 850,
      IM3: 775,
      IM2: 720,
      IM1: 675,
      IL: 625,
      NH: 535
    },

    OPIc: {
      AL: 960,
      IH: 915,
      IM3: 860,
      IM2: 765,
      IM1: 585
    }
  };

  function findRangeScore(score, ranges) {
    const row = ranges.find(
      item => score >= item.min && score <= item.max
    );

    return row ? row.toeic : null;
  }

  function convertLanguage(language) {
    const { type, score } = language;

    if (type === "TOEIC") {
      const value = Number(score);
      return value >= 0 && value <= 990 ? value : null;
    }

    if (type === "TEPS") {
      return findRangeScore(Number(score), tepsRanges);
    }

    if (type === "TEPS_S") {
      return findRangeScore(
        Number(score),
        tepsSpeakingRanges
      );
    }

    if (type === "TOEIC_S" || type === "OPIc") {
      return gradeLanguage[type]?.[String(score).toUpperCase()] ?? null;
    }

    return null;
  }

  // ------------------------------------------
  // 2. 공통 자격증 배점
  // 동일 분야에서는 상위 등급 1개만 인정
  // 분야별 점수를 합산하되 최대 20점
  // ------------------------------------------

  const commonCertificates = {
    koreanHistory: {
      5: ["한국사능력검정시험 1급"],
      2: ["한국사능력검정시험 2급"]
    },

    IT: {
      5: [
        "컴퓨터활용능력 1급",
        "정보처리기사"
      ],
      2: [
        "컴퓨터활용능력 2급",
        "정보처리산업기사",
        "사무자동화산업기사"
      ]
    },

    koreanLanguage: {
      5: [
        "KBS한국어능력 2-급",
        "한국실용글쓰기 2급",
        "한국실용글쓰기 1급"
      ],
      2: [
        "KBS한국어능력 3+급",
        "한국실용글쓰기 준2급"
      ]
    },

    foreignLanguage: {
      5: [
        "토익스피킹 AM",
        "토익스피킹 AH",
        "OPIc AL"
      ]
    }
  };

  function calculateCommonCertificates(certificates, major) {
    const owned = new Set(certificates);
    const details = {};
    let total = 0;

    for (const [field, grades] of Object.entries(commonCertificates)) {
      // 전산 지원자는 IT 공통 가점 제외
      if (field === "IT" && major === "전산") {
        details[field] = {
          score: 0,
          excluded: true,
          reason: "전산 지원자 IT 공통 가점 제외"
        };
        continue;
      }

      let fieldScore = 0;
      let selected = [];

      // 각 분야의 높은 배점부터 확인
      for (const [point, names] of Object.entries(grades).sort(
        (a, b) => Number(b[0]) - Number(a[0])
      )) {
        const matched = names.filter(name => owned.has(name));

        if (matched.length > 0) {
          fieldScore = Number(point);
          selected = matched;
          break;
        }
      }

      details[field] = {
        score: fieldScore,
        selected
      };

      total += fieldScore;
    }

    return {
      score: Math.min(total, 20),
      details
    };
  }

  // ------------------------------------------
  // 3. 직무 자격증 배점
  // 기사 10점 / 산업기사 5점
  // 동일 종류는 상위 등급 1개
  // 서로 다른 종류 최대 2개
  // ------------------------------------------

  const jobCertificates = {
    기계: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "건설기계정비기사",
        "건설기계설비기사",
        "공조냉동기계기사",
        "일반기계기사",
        "비파괴검사기사",
        "용접기사"
      ],
      산업기사: [
        "소방설비산업기사(기계분야)",
        "설비보전산업기사",
        "신재생에너지발전설비산업기사(태양광)",
        "에너지관리산업기사",
        "배관산업기사",
        "컴퓨터응용가공산업기사",
        "기계조립산업기사"
      ]
    },

    전기: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "전기기사",
        "전기공사기사",
        "소방설비기사(전기분야)"
      ],
      산업기사: [
        "전자산업기사",
        "신재생에너지발전설비산업기사(태양광)",
        "설비보전산업기사"
      ]
    },

    화공: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "화공기사",
        "에너지관리기사",
        "소음진동기사",
        "대기환경기사",
        "토양환경기사",
        "폐기물처리기사",
        "온실가스관리기사",
        "수질환경기사"
      ],
      산업기사: [
        "산업위생관리산업기사",
        "위험물산업기사"
      ]
    },

    토목: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "토목기사",
        "건설재료시험기사"
      ],
      산업기사: [
        "측량및지형공간정보산업기사",
        "콘크리트산업기사"
      ]
    },

    건축: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "건축기사",
        "실내건축기사",
        "건축설비기사"
      ],
      산업기사: [
        "콘크리트산업기사",
        "도시계획산업기사"
      ]
    },

    전산: {
      기사: [
        "가스기사",
        "산업안전기사",
        "건설안전기사",
        "정보통신기사",
        "정보보안기사",
        "정보처리기사",
        "빅데이터분석기사",
        "무선설비기사",
        "전자계산기기사",
        "컴퓨터시스템기사"
      ],
      산업기사: [
        "전파전자통신산업기사",
        "전자계산기제어산업기사",
        "방송통신산업기사",
        "사무자동화산업기사"
      ]
    }
  };

  function getJobCertificateKind(name, major) {
    const rules = jobCertificates[major];
    if (!rules) return null;

    for (const [grade, names] of Object.entries(rules)) {
      if (names.includes(name)) {
        // 동일 종류 상위 등급 비교를 위한 자격증 종류명
        return {
          name: name.replace(/기사$|산업기사$/, ""),
          grade,
          score: grade === "기사" ? 10 : 5
        };
      }
    }

    return null;
  }

  function calculateJobCertificates(certificates, major) {
    const bestByKind = new Map();

    certificates.forEach(name => {
      const item = getJobCertificateKind(name, major);
      if (!item) return;

      const previous = bestByKind.get(item.name);

      if (!previous || item.score > previous.score) {
        bestByKind.set(item.name, {
          certificate: name,
          score: item.score,
          grade: item.grade
        });
      }
    });

    const selected = [...bestByKind.entries()]
      .map(([kind, item]) => ({ kind, ...item }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    return {
      score: Math.min(
        selected.reduce((sum, item) => sum + item.score, 0),
        20
      ),
      selected,
      recognizedKinds: bestByKind.size
    };
  }

  // ------------------------------------------
  // 4. 고급 자격증
  // 보유자는 서류전형 면제 및 배수 외 선발
  // ------------------------------------------

  const advancedCertificates = {
    office: [
      "변호사",
      "해외변호사",
      "공인회계사",
      "AICPA",
      "세무사",
      "변리사",
      "공인노무사",
      "법무사"
    ],

    technical: {
      기술사: [
        "변리사",
        "가스기술사",
        "건설기계기술사",
        "건설안전기술사",
        "공조냉동기계기술사",
        "기계기술사",
        "기계안전기술사",
        "비파괴검사기술사",
        "산업기계설비기술사",
        "소방기술사",
        "소음진동기술사",
        "용접기술사",
        "건축전기설비기술사",
        "발송배전기술사",
        "산업계측제어기술사",
        "전기안전기술사",
        "전기응용기술사",
        "전자응용기술사",
        "대기관리기술사",
        "수질관리기술사",
        "토양환경기술사",
        "폐기물처리기술사",
        "화공기술사",
        "화공안전기술사",
        "산업위생관리기술사",
        "측량및지형공간정보기술사",
        "토목구조기술사",
        "토목시공기술사",
        "토질및기초기술사",
        "토목품질시험기술사",
        "건축구조기술사",
        "건축시공기술사",
        "건축기계설비기술사",
        "건축품질시험기술사",
        "건축사",
        "정보관리기술사",
        "정보통신기술사",
        "컴퓨터시스템응용기술사"
      ],

      기능장: [
        "가스기능장",
        "건설기계정비기능장",
        "기계가공기능장",
        "배관기능장",
        "에너지관리기능장",
        "용접기능장",
        "전기기능장",
        "전자기능장",
        "위험물기능장",
        "건축일반시공기능장",
        "통신설비기능장"
      ]
    }
  };

  function findAdvancedCertificates(certificates, major, options = {}) {
    const owned = new Set(certificates);
    const found = [];

    if (major === "사무") {
      advancedCertificates.office.forEach(name => {
        if (owned.has(name)) {
          if (name !== "AICPA" || options.aicpaVerified === true) {
            found.push(name);
          }
        }
      });
    } else {
      for (const names of Object.values(advancedCertificates.technical)) {
        names.forEach(name => {
          if (owned.has(name)) found.push(name);
        });
      }
    }

    return [...new Set(found)];
  }

  // ------------------------------------------
  // 5. 우대사항
  // ------------------------------------------

  function calculateBonus({
    employmentSupportRate = 0,
    socialEquityType = null,
    recruitmentCount = 0,
    socialEquityEligible = true
  }) {
    let employmentSupport = 0;
    let socialEquity = 0;
    const notes = [];

    // 취업지원대상자: 전형단계별 만점의 5% 또는 10%
    if ([5, 10].includes(Number(employmentSupportRate))) {
      employmentSupport = Number(employmentSupportRate);
    }

    // 사회형평적 우대: 중복 시 높은 가점 하나만
    if (socialEquityType) {
      const exceptional = [
        "disabled",
        "veterans"
      ].includes(socialEquityType);

      const eligibleByRecruitment =
        Number(recruitmentCount) >= 4 || exceptional;

      if (eligibleByRecruitment && socialEquityEligible) {
        socialEquity =
          socialEquityType === "disabled" ? 10 : 5;
      } else {
        notes.push(
          "사회형평적 우대 적용 조건을 충족하지 않아 가점에서 제외했습니다."
        );
      }
    }

    if (Number(recruitmentCount) > 0 && Number(recruitmentCount) < 4) {
      notes.push(
        "모집인원 4명 미만인 경우 사회형평적 우대는 장애·보훈 모집단위에 한해 적용됩니다."
      );
    }

    notes.push(
      "취업지원대상자 가점은 모집인원의 30% 선발 상한 및 모집인원 4명 미만 예외 조건을 별도로 확인해야 합니다."
    );

    return {
      employmentSupport,
      socialEquity,
      total: employmentSupport + socialEquity,
      notes
    };
  }

  // ------------------------------------------
  // 6. 최종 서류전형 계산
  // ------------------------------------------

  function calculate(input) {
    const {
      jobType,
      major,
      languageScores = [],
      certificates = [],
      employmentSupportRate = 0,
      socialEquityType = null,
      recruitmentCount = 0,
      socialEquityEligible = true,
      aicpaVerified = false,
      applicationPass = true
    } = input;

    if (!["office", "technical"].includes(jobType)) {
      throw new Error("jobType은 office 또는 technical이어야 합니다.");
    }

    if (jobType === "technical" && !jobCertificates[major]) {
      throw new Error("기술직 major가 올바르지 않습니다.");
    }

    if (jobType === "office" && major !== "사무") {
      throw new Error("사무직 major는 사무로 입력해야 합니다.");
    }

    // 고급 자격증 확인
    const advanced = findAdvancedCertificates(
      certificates,
      jobType === "office" ? "사무" : major,
      { aicpaVerified }
    );

    // 고급 자격증 보유자는 서류전형 면제
    if (advanced.length > 0) {
      return {
        status: "EXEMPT",
        message: "고급 자격증 보유자로 서류전형 면제 및 배수 외 선발 대상입니다.",
        advancedCertificates: advanced,
        applicationPass
      };
    }

    // 어학 점수 중 가장 높은 TOEIC 환산점수 적용
    const convertedLanguages = languageScores
      .map(item => ({
        type: item.type,
        originalScore: item.score,
        toeicScore: convertLanguage(item)
      }))
      .filter(item => item.toeicScore !== null)
      .sort((a, b) => b.toeicScore - a.toeicScore);

    const bestLanguage = convertedLanguages[0] || null;

    if (!bestLanguage) {
      return {
        status: "INVALID_LANGUAGE",
        message: "인정 가능한 영어 성적이 없거나 환산표에 없는 점수입니다.",
        convertedLanguages
      };
    }

    const languageMax = jobType === "office" ? 80 : 60;

    const languageScore = round2(
      (bestLanguage.toeicScore / 990) * languageMax
    );

    // 공통 자격증 점수
    const common = calculateCommonCertificates(
      certificates,
      major
    );

    // 직무 자격증 점수
    const job = jobType === "technical"
      ? calculateJobCertificates(certificates, major)
      : { score: 0, selected: [] };

    // 기본점수
    const basicScore = round2(
      languageScore + common.score + job.score
    );

    // 우대 가점
    const bonus = calculateBonus({
      employmentSupportRate,
      socialEquityType,
      recruitmentCount,
      socialEquityEligible
    });

    const totalScore = round2(
      basicScore + bonus.total
    );

    return {
      status: applicationPass ? "CALCULATED" : "APPLICATION_INVALID",
      message: applicationPass
        ? "서류전형 점수 계산 완료"
        : "입사지원서 적부심사 부적격으로 불합격 처리 대상입니다.",

      jobType,
      major,

      language: {
        selected: bestLanguage,
        alternatives: convertedLanguages,
        maxScore: languageMax,
        score: languageScore
      },

      commonCertificates: common,
      jobCertificates: job,

      basicScore,
      bonus,

      totalScore,

      advancedCertificates: [],

      rounding: "소수점 셋째 자리에서 반올림"
    };
  }

  return {
    year: 2026,
    recruitment: "하반기",
    stage: "서류전형",

    scoreStructure: {
      office: {
        language: 80,
        commonCertificates: 20,
        total: 100
      },
      technical: {
        language: 60,
        commonCertificates: 20,
        jobCertificates: 20,
        total: 100
      }
    },

    calculate,
    convertLanguage,
    calculateCommonCertificates,
    calculateJobCertificates,
    findAdvancedCertificates,

    // 기준 데이터 확인용
    data: {
      commonCertificates,
      jobCertificates,
      advancedCertificates,
      gradeLanguage
    }
  };
})();
