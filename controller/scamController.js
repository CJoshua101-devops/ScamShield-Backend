const prisma = require("../config/prisma");

// ==========================================
// SCAMSHIELD - SCAM DETECTION CONTROLLER
// ==========================================

const scanContent = async (req, res) => {
  try {
    const { type, content } = req.body || {};

    // 1. Validate required fields
    if (
      typeof type !== "string" ||
      typeof content !== "string" ||
      !type.trim() ||
      !content.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid scan type and content"
      });
    }

    const scanType = type.trim().toLowerCase();
    const scanContentText = content.trim();

    // 2. Validate content length
    if (scanContentText.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Content is too long. Maximum length is 10000 characters."
      });
    }

    // 3. Validate scan category
    const allowedTypes = [
      "link",
      "message",
      "phone",
      "email"
    ];

    if (!allowedTypes.includes(scanType)) {
      return res.status(400).json({
       success: false,
       message: "Invalid scan type"
     });
   }

    // 4. Scam detection patterns
    const suspiciousPatterns = [
      {
        label: "Urgent language",
        pattern: /\burgent\b|\bimmediately\b|\bact now\b/i
      },
      {
        label: "Account verification request",
        pattern: /verify your account|account verification/i
      },
      {
        label: "Prize or reward promise",
        pattern: /claim your prize|free gift|you have won|congratulations/i
      },
      {
        label: "Money transfer request",
        pattern: /send money|transfer funds|payment required/i
      },
      {
        label: "Password or banking information request",
        pattern: /password|bank details|credit card|pin number/i
      },
      {
        label: "Suspicious call to action",
        pattern: /click here|act now|open this link/i
      },
      {
        label: "Account suspension threat",
        pattern: /account suspended|account blocked|account restricted/i
      },
      {
        label: "OTP request",
        pattern: /share your otp|send your otp|provide your otp/i
      }
    ];

    // 5. Check suspicious patterns
    let detectedIndicators = [];

    suspiciousPatterns.forEach((item) => {
      if (item.pattern.test(scanContentText)) {
        detectedIndicators.push(item.label);
      }
    });

    // 6. Additional URL detection
    if (scanType === "link") {
      let parsedUrl;

      try {
        const urlToCheck = /^https?:\/\//i.test(scanContentText)
          ? scanContentText
          : `https://${scanContentText}`;

        parsedUrl = new URL(urlToCheck);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
         throw new Error("Unsupported URL protocol");
        }

        if (!parsedUrl.hostname) {
          throw new Error("Missing hostname");
        }

      } catch (error) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid HTTP or HTTPS URL"
        });
      }

      const hostname = parsedUrl.hostname.toLowerCase();

      const urlText = (
        hostname +
        parsedUrl.pathname +
        parsedUrl.search
      ).toLowerCase();

      // Suspicious URL wording
      if (
        /\b(secure|verify|verification|account|login|wallet|update|confirm|bank|payment|claim|bonus|prize)\b/i.test(
          urlText
        )
      ) {
        detectedIndicators.push(
          "Suspicious account, verification or login wording in URL"
        );
      }

      // URL shorteners
      const shortenerDomains = [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "is.gd",
        "cutt.ly",
        "shorturl.at"
      ];

      if (shortenerDomains.includes(hostname)) {
        detectedIndicators.push(
          "URL uses a link shortening service"
        );
      }

      // IP address detection
      const isIPAddress =
        /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);

      if (isIPAddress) {
        detectedIndicators.push(
          "URL uses an IP address instead of a domain name"
        );
      }

      // Internationalized domain detection
      if (hostname.includes("xn--")) {
        detectedIndicators.push(
          "URL contains an encoded internationalized domain"
        );
      }

      // Embedded credentials
      if (parsedUrl.username || parsedUrl.password) {
        detectedIndicators.push(
          "URL contains embedded login credentials"
        );
      }
    }

    // 7. Remove duplicate indicators
    detectedIndicators = [...new Set(detectedIndicators)];

    // 8. Calculate risk level
    const indicatorCount = detectedIndicators.length;

    let riskLevel = "LOW";

    if (indicatorCount >= 3) {
      riskLevel = "CRITICAL";
    } else if (indicatorCount === 2) {
      riskLevel = "HIGH";
    } else if (indicatorCount === 1) {
      riskLevel = "MEDIUM";
    }

    // 9. Determine suspicious status
    const suspicious = indicatorCount > 0;

    // 10. Generate response message
    const message = suspicious
      ? "Potential scam indicators detected. Exercise caution."
      : "No obvious scam indicators detected.";

    // 11. Get authenticated user
    const userId = Number(req.user?.userId ?? req.user?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    // 12. Save scan in PostgreSQL using Prisma
    const savedScan = await prisma.scan.create({
      data: {
        userId,
        type: scanType,
        content: scanContentText,
        riskLevel,
        suspicious,
        indicators: detectedIndicators,
        message
      }
    });

    // 13. Return scan results
    return res.status(201).json({
      success: true,
      message: "Scan completed and saved successfully",
      scan: {
        id: savedScan.id,
        type: savedScan.type,
        scanType: savedScan.type,
        riskLevel: savedScan.riskLevel,
        suspicious: savedScan.suspicious,
        indicators: savedScan.indicators,
        message: savedScan.message,
        createdAt: savedScan.createdAt
      }
    });

  } catch (error) {
    console.error("Scam detection error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete scam scan"
    });
  }
};
 const getScanHistory = async (req, res) => {
  try {
    const userId = Number(req.user?.userId ?? req.user?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const scans = await prisma.scan.findMany({
      where: {
        userId: userId
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: scans.length,
      scans
    });

  } catch (error) {
    console.error("Scan history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve scan history"
    });
  }
};

module.exports = {
   scanContent,
   getScanHistory
 };