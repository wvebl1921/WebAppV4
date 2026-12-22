// ============================================
// NEIL BARDAL - ADMIN AUTHORIZATION
// Password verification + 10-minute token
// ============================================

const crypto = require("node:crypto");

const TOKEN_LIFETIME = 10 * 60;

const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
};

function reply(statusCode, data) {
    return {
        statusCode,
        headers,
        body: JSON.stringify(data)
    };
}

function signToken(payload, secret) {
    const encoded = Buffer.from(
        JSON.stringify(payload)
    ).toString("base64url");

    const signature = crypto
        .createHmac("sha256", secret)
        .update(encoded)
        .digest("base64url");

    return encoded + "." + signature;
}

exports.handler = async (event) => {

    if (event.httpMethod !== "POST") {
        return reply(405, {
            success: false,
            error: "POST required"
        });
    }

    try {

        const adminPassword =
            process.env.BARDAL_ADMIN_PASSWORD;

        const tokenSecret =
            process.env.BARDAL_TOKEN_SECRET;

        if (!adminPassword || !tokenSecret) {
            return reply(503, {
                success: false,
                error: "Bardal administrator security not configured"
            });
        }

        const data = JSON.parse(
            event.body || "{}"
        );

        const password = data.password;

        if (
            typeof password !== "string" ||
            password.length === 0 ||
            password.length > 256
        ) {
            return reply(400, {
                success: false,
                error: "Invalid password request"
            });
        }

        const supplied = crypto
            .createHash("sha256")
            .update(password)
            .digest();

        const expected = crypto
            .createHash("sha256")
            .update(adminPassword)
            .digest();

        const valid = crypto.timingSafeEqual(
            supplied,
            expected
        );

        if (!valid) {
            return reply(401, {
                success: false,
                authorized: false
            });
        }

        const now = Math.floor(Date.now() / 1000);

        const payload = {
            purpose: "bardal-live-admin",
            iat: now,
            exp: now + TOKEN_LIFETIME,
            nonce: crypto.randomBytes(16)
                .toString("hex")
        };

        const token = signToken(
            payload,
            tokenSecret
        );

        return reply(200, {
            success: true,
            authorized: true,
            token,
            expiresIn: TOKEN_LIFETIME
        });

    } catch (error) {

        return reply(400, {
            success: false,
            error: "Invalid request"
        });

    }
};
