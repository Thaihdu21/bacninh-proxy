const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json());

const BASE_URL = "https://bacninh.edu.vn";
const SITE_ID  = "45610";

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ─── Route 1: Lấy captcha ─────────────────────────────────────────────────────
app.get("/bacninh/captcha", async (_req, res) => {
  try {
    const r = await axios.get(
      `${BASE_URL}/api/Common/Captcha/getCaptcha`,
      {
        params: {
          returnType: "image",
          site: SITE_ID,
          width: 150,
          height: 50,
          t: Date.now(),
        },
        responseType: "arraybuffer",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Referer: `${BASE_URL}/diemthi10`,
        },
      }
    );

    // Lấy cookie từ response
    const cookies = r.headers["set-cookie"] || [];
    const cookieStr = cookies.map(c => c.split(";")[0]).join("; ");

    // Trả về ảnh + cookie
    res.json({
      cookie: cookieStr,
      image: Buffer.from(r.data).toString("base64"),
    });
  } catch (err) {
    res.status(500).json({ error: true, message: err.message });
  }
});

// ─── Route 2: Tra cứu ─────────────────────────────────────────────────────────
app.post("/bacninh/tracuu", async (req, res) => {
  const { keyword, captcha_text, cookie } = req.body;

  if (!keyword || !captcha_text || !cookie) {
    return res.status(400).json({ error: true, message: "Thiếu keyword, captcha_text hoặc cookie" });
  }

  try {
    const params = new URLSearchParams({
      layout:                    "Decl.DataSet.Detail.default",
      orderBy:                   "",
      type:                      "Decl.DataSet",
      pageNo:                    "1",
      itemsPerPage:              "1",
      hasInnerActions:           "0",
      hasHeaderInnerActions:     "0",
      clearFilterText:           "Xóa bộ lọc",
      service:                   "Content.Decl.DataSet.Grouping.select",
      itemId:                    "6a155b3ac35ebbf7dd003a02",
      gridModuleParentId:        "14",
      page:                      "",
      modulePosition:            "0",
      moduleParentId:            "-1",
      unRegex:                   "",
      _startTime:                String(Date.now() - 5000),
      keyword:                   keyword,
      BDC_UserSpecifiedCaptchaId: captcha_text,
      captcha_check:             captcha_text,
      captcha_code:              captcha_text,
      _t:                        String(Date.now()),
    });

    const r = await axios.post(
      `${BASE_URL}/?module=Content.Listing&moduleId=1008&cmd=redraw&site=${SITE_ID}&url_mode=rewrite&submitFormId=1008&page=&site=${SITE_ID}`,
      params.toString(),
      {
        headers: {
          "Content-Type":  "application/x-www-form-urlencoded",
          "User-Agent":    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Referer:         `${BASE_URL}/diemthi10`,
          Cookie:          cookie,
        },
        timeout: 15000,
      }
    );

    res.json({ html: r.data });
  } catch (err) {
    const status  = err.response?.status || 502;
    const message = err.response?.data   || err.message;
    res.status(status).json({ error: true, message });
  }
});

app.listen(PORT, () => console.log(`Proxy running on port ${PORT}`));
