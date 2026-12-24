import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fetchCatalog, getPublicBaseUrl } from "./api";
import ApiDetail from "./components/ApiDetail";
import KeyPanel from "./components/KeyPanel";
import AboutPage from "./components/AboutPage";
import ContactPage from "./components/ContactPage";
import useIsPhone from "./useIsPhone";

// 허브는 로컬에서 3000번 포트에 따로 뜬다. 운영은 같은 오리진의 최상위 경로다.
function resolveHubUrl() {
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "http://localhost:3000";
  }
  return "/";
}

function App() {
  /*
    **휴대폰에서도 쓸 수 있어야 한다**(2026-12-03). 종전에는 머리말이 가로로 넘쳐 문서가
    792px 가 되고(화면 390px) 전체가 축소돼 보였다. 목록(300px 고정)과 본문을 나란히 둔
    것도 폰에서는 본문이 90px 밖에 남지 않았다.
  */
  const isPhone = useIsPhone();

  /*
    **폰에서도 API 목록은 왼쪽에 있다**(2026-12-03 사용자 요청). 처음에는 목록을 본문 위로
    올려 위아래로 세웠는데, 큰 화면과 **자리가 달라** 같은 화면으로 읽히지 않았다.
    지금은 큰 화면과 같은 왼쪽이되 **접었다 펴는 서랍**이다 — 지도·부동산의 왼쪽 패널과 같다.

    기본은 **접힘**이다. 목록이 화면을 덮은 채로 열리면 정작 보려던 API 설명이 안 보인다.
  */
  const [drawerOpen, setDrawerOpen] = useState(false);
  const headerRef = useRef(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  /*
    서랍은 머리말 **아래에서** 시작해야 한다. 머리말은 폰에서 두 줄이라 높이가 달라지므로
    숫자로 적지 않고 재서 쓴다(`ResizeObserver`).
  */
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) {
      return undefined;
    }
    const measure = () => setHeaderHeight(el.getBoundingClientRect().height);
    measure();
    if (typeof ResizeObserver !== "function") {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [catalog, setCatalog] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  // 실행해 보기에 함께 보낼 API 키. 화면에서만 들고 있다(저장하지 않는다).
  const [apiKey, setApiKey] = useState("");
  // 실행해 보기로 호출할 때마다 1씩 올린다. KeyPanel 이 이 값을 보고 "오늘 사용"을 다시 읽는다.
  const [usageTick, setUsageTick] = useState(0);
  const [isHubHovered, setIsHubHovered] = useState(false);
  const [isLogoutHovered, setIsLogoutHovered] = useState(false);
  const [activePage, setActivePage] = useState("docs");
  const [hoveredTab, setHoveredTab] = useState(null);

  useEffect(() => {
    fetchCatalog()
      .then((data) => {
        setCatalog(data);
        const firstGroup = data.groups && data.groups[0];
        const firstApi = firstGroup && firstGroup.apis && firstGroup.apis[0];
        if (firstApi) setSelectedId(firstApi.id);
      })
      .catch((error) => setLoadError(error.message));
  }, []);

  const apis = useMemo(() => {
    if (!catalog) return [];
    return catalog.groups.reduce((all, group) => all.concat(group.apis), []);
  }, [catalog]);

  const selectedApi = apis.find((api) => api.id === selectedId) || null;
  const username = window.SjLabAuth ? window.SjLabAuth.getUsername() : "";

  const handleLogout = () => {
    if (window.SjLabAuth) window.SjLabAuth.logout();
  };

  // sj-lab-mapservice 의 .nav-btn / .nav-btn.active / .nav-btn:hover 와 같은 값.
  // 그 쪽의 ::before 훑고 지나가는 반짝임 효과는 인라인 스타일로 만들 수 없어 넣지 않았다.
  const getTabStyle = (tabKey) => {
    const isSelected = activePage === tabKey;
    const isHovered = hoveredTab === tabKey;

    if (isSelected) {
      return {
        ...tabBaseStyle,
        background: "#2563eb",
        color: "#ffffff",
        boxShadow: "0 2px 8px rgba(37, 99, 235, 0.45)",
      };
    }

    return {
      ...tabBaseStyle,
      background: isHovered ? "rgba(148, 178, 232, 0.14)" : "transparent",
      color: isHovered ? "#ffffff" : "rgba(226, 232, 240, 0.72)",
    };
  };

  return (
    <div style={pageStyle}>
      <header ref={headerRef} style={isPhone ? { ...headerStyle, ...headerPhoneStyle } : headerStyle}>
        <div style={brandStyle}>
          <span style={brandMarkStyle}>API</span>
          <div style={brandTextBoxStyle}>
            <div style={brandTitleStyle}>SJ-LAB OpenAPI</div>
            <div style={brandSubStyle}>지도 · 시설물 데이터를 바로 가져다 쓰기</div>
          </div>
        </div>

        {/* sj-lab-mapservice 의 .header-right 와 같은 배치 순서:
            허브 링크 → 화면 전환 탭 → (구분선) 아이디 · 로그아웃 */}
        <div style={isPhone ? { ...headerRightStyle, ...headerRightPhoneStyle } : headerRightStyle}>
          <a
            href={resolveHubUrl()}
            title="sj-lab 허브로 이동"
            style={isHubHovered ? { ...hubLinkStyle, ...hubLinkHoverStyle } : hubLinkStyle}
            onMouseEnter={() => setIsHubHovered(true)}
            onMouseLeave={() => setIsHubHovered(false)}
            onFocus={() => setIsHubHovered(true)}
            onBlur={() => setIsHubHovered(false)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 5h6v6H4zM14 5h6v6h-6zM4 13h6v6H4zM14 13h6v6h-6z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
            <span>허브</span>
          </a>

          <nav style={headerNavStyle} aria-label="화면 전환">
            <button
              type="button"
              style={getTabStyle("docs")}
              onClick={() => setActivePage("docs")}
              onMouseEnter={() => setHoveredTab("docs")}
              onMouseLeave={() => setHoveredTab(null)}
              onFocus={() => setHoveredTab("docs")}
              onBlur={() => setHoveredTab(null)}
            >
              API 문서
            </button>
            <button
              type="button"
              style={getTabStyle("about")}
              onClick={() => setActivePage("about")}
              onMouseEnter={() => setHoveredTab("about")}
              onMouseLeave={() => setHoveredTab(null)}
              onFocus={() => setHoveredTab("about")}
              onBlur={() => setHoveredTab(null)}
            >
              소개
            </button>
            <button
              type="button"
              style={getTabStyle("contact")}
              onClick={() => setActivePage("contact")}
              onMouseEnter={() => setHoveredTab("contact")}
              onMouseLeave={() => setHoveredTab(null)}
              onFocus={() => setHoveredTab("contact")}
              onBlur={() => setHoveredTab(null)}
            >
              저장소 · 문의
            </button>
          </nav>

          <div style={userBoxStyle}>
            {username && (
              <span style={userNameStyle}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={userIconStyle}>
                  <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                <strong style={userNameStrongStyle}>{username}</strong>님
                {window.SjLabAuth && window.SjLabAuth.isOrgAdmin && window.SjLabAuth.isOrgAdmin() ? (
                  <span style={roleAdminPillStyle}>관리자</span>
                ) : (
                  <span style={roleUserPillStyle}>일반계정</span>
                )}
              </span>
            )}
            <button
              type="button"
              style={isLogoutHovered ? { ...logoutButtonStyle, ...logoutButtonHoverStyle } : logoutButtonStyle}
              onClick={handleLogout}
              onMouseEnter={() => setIsLogoutHovered(true)}
              onMouseLeave={() => setIsLogoutHovered(false)}
              onFocus={() => setIsLogoutHovered(true)}
              onBlur={() => setIsLogoutHovered(false)}
            >
              로그아웃
            </button>
          </div>
        </div>
      </header>

      {activePage === "docs" && loadError && (
        <div style={errorBannerStyle}>
          {loadError} — API 서버(<code>sj-lab-openapi</code>)가 떠 있는지 확인해 주세요.
        </div>
      )}

      {activePage === "docs" && (
        <div style={isPhone ? { ...bodyStyle, ...bodyPhoneStyle } : bodyStyle}>
          <nav style={isPhone ? sidebarDrawerStyle(drawerOpen, headerHeight) : sidebarStyle}>
            <div style={baseUrlBoxStyle}>
              <div style={baseUrlLabelStyle}>기본 주소</div>
              <code style={baseUrlValueStyle}>{getPublicBaseUrl()}</code>
            </div>
            {catalog &&
              catalog.groups.map((group) => (
                <div key={group.id} style={groupStyle}>
                  <div style={groupTitleStyle}>{group.title}</div>
                  <div style={groupDescStyle}>{group.description}</div>
                  {group.apis.map((api) => {
                    const active = api.id === selectedId;
                    return (
                      <button
                        key={api.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(api.id);
                          // 고르면 서랍을 닫는다 — 열어 둔 채로는 고른 API 설명이 안 보인다
                          setDrawerOpen(false);
                        }}
                        style={active ? apiItemActiveStyle : apiItemStyle}
                      >
                        <span style={methodBadgeStyle}>{api.method}</span>
                        <span style={apiItemTextStyle}>
                          <span style={apiItemTitleStyle}>{api.title}</span>
                          <span style={apiItemPathStyle}>{api.path}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            {!catalog && !loadError && <div style={sidebarLoadingStyle}>불러오는 중…</div>}
          </nav>

          {/*
            폰에서만 보이는 **서랍 손잡이**. 펼쳤을 때는 서랍 안쪽 오른쪽 끝, 접었을 때는
            화면 왼쪽 가장자리에 붙는다 — 접었을 때 바깥에 두지 않으면 서랍과 함께 화면
            밖으로 빠져나가 누를 수 없다(지도·부동산에서 같은 함정을 겪었다).
          */}
          {isPhone && (
            <button
              type="button"
              style={drawerHandleStyle(drawerOpen, headerHeight)}
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-label={drawerOpen ? "API 목록 접기" : "API 목록 펼치기"}
              title={drawerOpen ? "API 목록 접기" : "API 목록 펼치기"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d={drawerOpen ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}

          {/* 펼쳤을 때 뒤를 덮어 둔다 — 눌러서 닫을 수 있고, 뒤 내용과 섞여 보이지 않는다 */}
          {isPhone && drawerOpen && (
            <div style={drawerScrimStyle(headerHeight)} onClick={() => setDrawerOpen(false)} />
          )}

          <main style={mainStyle}>
            {catalog && catalog.notice && <div style={noticeStyle}>{catalog.notice}</div>}
            <KeyPanel selectedKey={apiKey} onSelectKey={setApiKey} usageTick={usageTick} />
            {selectedApi ? (
              <ApiDetail
                api={selectedApi}
                apiKey={apiKey}
                onCalled={() => setUsageTick((tick) => tick + 1)}
              />
            ) : (
              !loadError && <div style={placeholderStyle}>왼쪽에서 API를 고르세요.</div>
            )}
          </main>
        </div>
      )}

      {activePage === "about" && (
        <AboutPage onGoDocs={() => setActivePage("docs")} catalog={catalog} />
      )}

      {activePage === "contact" && (
        <ContactPage />
      )}
    </div>
  );
}

export default App;

const pageStyle = {
  display: "flex",
  flexDirection: "column",
  minHeight: "100vh",
  background: "#f8fafc",
};

const headerStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "1rem",
  padding: "0.9rem 1.5rem",
  background: "linear-gradient(135deg, #2563eb 0%, #1e3a8a 100%)",
  color: "#ffffff",
  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.18)",
  position: "sticky",
  top: 0,
  zIndex: 10,
};

// 768px 쯤에서 오른쪽(허브 · 탭 · 아이디 · 관리자/일반계정 · 로그아웃)이 다 들어가지 않으면
// 부제가 말줄임으로 줄어든다(2026-12-18 — 아이디 옆 표시가 생기며 38px 넘쳤다).
const brandStyle = { display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 };

const brandTextBoxStyle = { minWidth: 0 };

const brandMarkStyle = {
  flexShrink: 0,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "38px",
  height: "38px",
  borderRadius: "10px",
  background: "rgba(255, 255, 255, 0.18)",
  fontFamily: "Poppins, Inter, sans-serif",
  fontWeight: 600,
  fontSize: "0.8rem",
  letterSpacing: "0.04em",
};

const brandTitleStyle = {
  fontFamily: "Poppins, Inter, sans-serif",
  fontWeight: 600,
  fontSize: "1.05rem",
  lineHeight: 1.2,
};

const brandSubStyle = { fontSize: "0.78rem", opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

// 아래 헤더 오른쪽 스타일은 sj-lab-mapservice 의 css/components/header.css 와 같은 값이다
// (.header-right / .nav / .nav-btn / .user-box / .user-name / .logout-btn).
// 한쪽을 바꾸면 다른 쪽도 함께 고칠 것.
const headerRightStyle = { display: "flex", alignItems: "center", gap: "1.25rem" };

/*
  **폰에서는 머리말이 두 줄이다**(2026-12-03). 종전에는 단추들이 한 줄에 다 들어가지 못해
  화면 밖으로 삐져나가 **문서가 792px 로 넓어졌고**(화면 390px) 브라우저가 전체를 축소해
  보여 주었다. 부동산 화면과 같은 방식으로 고쳤다.
*/

const headerPhoneStyle = {
  flexDirection: "column",
  alignItems: "stretch",
  gap: "0.55rem",
  padding: "0.7rem 0.8rem 0.85rem",
};

/*
  메뉴 줄은 **한 줄에 두고 가로로 민다.** 줄바꿈을 허용하면 머리말이 네 줄이 되어 화면을
  너무 많이 먹는다. 스크롤 막대는 단추에서 띄운다(붙어 있으면 단추의 일부로 보인다).
*/
/*
  **가로 스크롤 막대를 숨긴다**(2026-12-03 사용자 지적 2회: "머리말과 x 스크롤이 겹쳐서
  나온다").

  막대는 스크롤 상자의 **아래 끝**에 그려진다. 머리말이 얕아서 막대를 어디에 두든 아래 선과
  가까워 겹쳐 보인다. 상자를 띄워 봤지만 여전했다.

  그래서 막대를 **지우고**, 대신 오른쪽 끝을 **흐리게** 해 "옆으로 더 있다" 를 알린다.
  손가락으로 미는 것은 막대가 없어도 된다. 지도(`mobile.css`)와 같은 방식이다.
*/
const headerRightPhoneStyle = {
  gap: "0.45rem",
  flexWrap: "nowrap",
  overflowX: "auto",
  minWidth: 0,
  scrollbarWidth: "none",
  msOverflowStyle: "none",
  WebkitMaskImage: "linear-gradient(to right, #000 calc(100% - 28px), transparent 100%)",
  maskImage: "linear-gradient(to right, #000 calc(100% - 28px), transparent 100%)",
};

const headerNavStyle = {
  flexShrink: 0,
  display: "flex",
  gap: "0.15rem",
  background: "rgba(148, 178, 232, 0.1)",
  padding: "0.22rem",
  borderRadius: "12px",
  border: "1px solid rgba(148, 178, 232, 0.16)",
};

const tabBaseStyle = {
  border: "none",
  padding: "0.42rem 1.05rem",
  borderRadius: "9px",
  cursor: "pointer",
  fontSize: "0.85rem",
  fontWeight: 500,
  whiteSpace: "nowrap",
  transition: "background 0.18s ease, color 0.18s ease",
};

const userBoxStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.6rem",
  paddingLeft: "1.25rem",
  borderLeft: "1px solid rgba(148, 178, 232, 0.2)",
};

const userNameStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
  fontSize: "0.82rem",
  fontWeight: 400,
  color: "rgba(226, 232, 240, 0.7)",
  whiteSpace: "nowrap",
};

const userNameStrongStyle = {
  fontWeight: 600,
  color: "#f8fafc",
  maxWidth: "140px",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const userIconStyle = { flexShrink: 0, color: "rgba(148, 178, 232, 0.9)" };

const hubLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  padding: "0.38rem 0.8rem",
  borderRadius: "999px",
  border: "1px solid rgba(148, 178, 232, 0.28)",
  color: "rgba(226, 232, 240, 0.82)",
  fontSize: "0.78rem",
  fontWeight: 500,
  letterSpacing: "0.02em",
  textDecoration: "none",
  whiteSpace: "nowrap",
  transition: "background 0.18s ease, color 0.18s ease, border-color 0.18s ease",
};

const hubLinkHoverStyle = {
  background: "rgba(255, 255, 255, 0.1)",
  border: "1px solid rgba(148, 178, 232, 0.5)",
  color: "#ffffff",
};

const logoutButtonStyle = {
  padding: "0.4rem 0.95rem",
  borderRadius: "999px",
  border: "1px solid rgba(255, 255, 255, 0.2)",
  background: "rgba(255, 255, 255, 0.08)",
  color: "rgba(226, 232, 240, 0.85)",
  fontSize: "0.78rem",
  fontWeight: 500,
  letterSpacing: "0.03em",
  cursor: "pointer",
  whiteSpace: "nowrap",
  transition: "background 0.18s ease, color 0.18s ease",
};

const logoutButtonHoverStyle = {
  background: "rgba(255, 255, 255, 0.16)",
  color: "#ffffff",
};

const errorBannerStyle = {
  padding: "0.7rem 1.5rem",
  background: "#fef2f2",
  color: "#b91c1c",
  fontSize: "0.88rem",
  borderBottom: "1px solid #fecaca",
};

const bodyStyle = { display: "flex", alignItems: "flex-start", gap: "1.5rem", padding: "1.5rem", flex: 1 };

/* 폰: 목록과 본문을 위아래로 세운다(나란히 두면 둘 다 너무 좁다) */
/*
  폰: 목록과 본문을 위아래로 세운다(나란히 두면 둘 다 너무 좁다).
  **`alignItems: stretch` 가 꼭 있어야 한다** — 바깥이 `flex-start` 라 세로로 세우면 자식 폭이
  '내용에 맞춤' 이 되어, 안에 넓은 것(표·코드)이 하나라도 있으면 **본문이 통째로 늘어나
  문서가 넓어진다**(2026-12-03 실측: 화면 390px 인데 문서 480px).
*/
const bodyPhoneStyle = { flexDirection: "column", alignItems: "stretch", gap: "1rem", padding: "0.9rem" };

/*
  **폰에서 목록은 왼쪽에서 나오는 서랍이다**(2026-12-03 사용자 요청).

  큰 화면과 **같은 쪽(왼쪽)** 이어야 같은 화면으로 읽힌다. 처음에는 본문 위로 올려 위아래로
  세웠는데 자리가 달라 헷갈렸다. 300px 고정 + `sticky` 를 그대로 두는 것도 안 된다 —
  본문이 90px 밖에 남지 않는다.

  `top` 은 머리말 높이다(재서 넣는다). 머리말이 폰에서 두 줄이라 숫자로 적을 수 없다.
*/
const sidebarDrawerStyle = (open, headerHeight) => ({
  position: "fixed",
  top: headerHeight + "px",
  left: 0,
  bottom: 0,
  width: "min(320px, 86vw)",
  maxHeight: "none",
  flex: "0 0 auto",
  zIndex: 9,
  background: "#f1f5f9",
  borderRight: "1px solid #cbd5e1",
  boxShadow: open ? "6px 0 20px rgba(15, 23, 42, 0.18)" : "none",
  padding: "0.9rem 0.8rem 1.2rem",
  overflowY: "auto",
  boxSizing: "border-box",
  transform: open ? "translateX(0)" : "translateX(-100%)",
  transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s ease",
});

/*
  손잡이. 펼쳤을 때는 서랍 오른쪽 끝에 붙고, 접었을 때는 **화면 왼쪽 가장자리**에 남는다 —
  접었을 때도 서랍을 따라 밖으로 내보내면 누를 수가 없다.
*/
const drawerHandleStyle = (open, headerHeight) => ({
  position: "fixed",
  top: "calc(" + headerHeight + "px + 42vh)",
  left: open ? "min(320px, 86vw)" : 0,
  transform: "translateY(-50%)",
  zIndex: 10,
  width: "26px",
  height: "52px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  border: "1px solid #cbd5e1",
  borderLeft: open ? "none" : "1px solid #cbd5e1",
  borderRadius: open ? "0 8px 8px 0" : "0 8px 8px 0",
  background: "#ffffff",
  color: "#334155",
  boxShadow: "2px 0 10px rgba(15, 23, 42, 0.14)",
  cursor: "pointer",
  transition: "left 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
});

/* 서랍을 펼쳤을 때 뒤를 덮는 막 — 눌러서 닫는다 */
const drawerScrimStyle = (headerHeight) => ({
  position: "fixed",
  top: headerHeight + "px",
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 8,
  background: "rgba(15, 23, 42, 0.32)",
});

const sidebarStyle = {
  width: "300px",
  flex: "0 0 300px",
  position: "sticky",
  top: "5.2rem",
  maxHeight: "calc(100vh - 6.5rem)",
  overflowY: "auto",
};

const baseUrlBoxStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "0.7rem 0.85rem",
  marginBottom: "1rem",
};

const baseUrlLabelStyle = { fontSize: "0.72rem", color: "#64748b", marginBottom: "0.25rem" };

const baseUrlValueStyle = { fontSize: "0.78rem", color: "#0f172a", wordBreak: "break-all" };

const groupStyle = { marginBottom: "1.25rem" };

const groupTitleStyle = {
  fontFamily: "Poppins, Inter, sans-serif",
  fontWeight: 600,
  fontSize: "0.95rem",
  color: "#0f172a",
  marginBottom: "0.2rem",
};

const groupDescStyle = { fontSize: "0.78rem", color: "#64748b", lineHeight: 1.5, marginBottom: "0.6rem" };

const apiItemStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.55rem",
  width: "100%",
  textAlign: "left",
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  padding: "0.5rem 0.6rem",
  marginBottom: "0.35rem",
  cursor: "pointer",
};

const apiItemActiveStyle = {
  ...apiItemStyle,
  // border 와 borderColor 를 섞어 쓰면 React 가 경고를 낸다 — 항상 border 한 줄로 덮어쓴다.
  border: "1px solid #2563eb",
  background: "#eff6ff",
  boxShadow: "0 0 0 1px #2563eb inset",
};

const methodBadgeStyle = {
  fontSize: "0.65rem",
  fontWeight: 600,
  letterSpacing: "0.04em",
  color: "#1e40af",
  background: "#dbeafe",
  borderRadius: "4px",
  padding: "0.15rem 0.35rem",
};

const apiItemTextStyle = { display: "flex", flexDirection: "column", minWidth: 0 };

const apiItemTitleStyle = { fontSize: "0.88rem", color: "#0f172a" };

const apiItemPathStyle = {
  fontSize: "0.72rem",
  color: "#64748b",
  fontFamily: "SFMono-Regular, Consolas, monospace",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const sidebarLoadingStyle = { fontSize: "0.85rem", color: "#64748b" };

const mainStyle = { flex: 1, minWidth: 0 };

const noticeStyle = {
  background: "#f1f5f9",
  border: "1px solid #cbd5e1",
  color: "#334155",
  borderRadius: "10px",
  padding: "0.7rem 0.9rem",
  fontSize: "0.85rem",
  marginBottom: "1rem",
};

const placeholderStyle = { color: "#64748b", fontSize: "0.9rem" };

// 아이디 옆 "관리자 / 일반계정" 표시(2026-12-18 사용자 요청). 다섯 사이트가 같은 모양이다
// (관리자 페이지 sj-lab-admin-web 의 Header.js 와 지도 css/components/header.css 의 .role-pill).
const roleAdminPillStyle = {
  marginLeft: "0.2rem",
  padding: "0.12rem 0.45rem",
  borderRadius: "999px",
  background: "rgba(99, 102, 241, 0.26)",
  border: "1px solid rgba(165, 180, 252, 0.4)",
  color: "#c7d2fe",
  fontSize: "0.68rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  flexShrink: 0,
};

const roleUserPillStyle = {
  ...roleAdminPillStyle,
  // 회청색이 헤더 바탕에 묻혀 안 보였다(2026-12-18 사용자 지적) — 밝은 청록으로 바꿨다. 다섯 사이트 같은 값.
  background: "rgba(45, 212, 191, 0.24)",
  border: "1px solid rgba(94, 234, 212, 0.6)",
  color: "#ccfbf1",
};
