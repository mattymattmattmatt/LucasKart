package au.longbaygames.lucaskart;

import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashMap;
import java.util.Locale;

final class BrowserPeer {
    private final DataInputStream in;
    private final DataOutputStream out;

    interface Asset {
        InputStream open() throws IOException;
    }

    BrowserPeer(DataInputStream dataInputStream, DataOutputStream dataOutputStream) {
        this.in = dataInputStream;
        this.out = dataOutputStream;
    }

    private void header(String str) throws IOException {
        this.out.writeBytes(String.valueOf(str) + "\r\n\r\n");
    }

    private String line() throws IOException {
        StringBuilder sb = new StringBuilder();
        while (sb.length() < 2048) {
            int unsignedByte = this.in.readUnsignedByte();
            if (unsignedByte == 13 && this.in.readUnsignedByte() == 10) {
                return sb.toString();
            }
            if (unsignedByte < 32 || unsignedByte > 126) {
                throw new IOException();
            }
            sb.append((char) unsignedByte);
        }
        throw new IOException();
    }

    boolean upgrade(String str, String str2, Asset asset) throws IOException {
        String strLine = line();
        HashMap map = new HashMap();
        int length = 12288;
        while (true) {
            String strLine2 = line();
            if (!strLine2.isEmpty()) {
                int iIndexOf = strLine2.indexOf(58);
                if (iIndexOf <= 0 || (length = length - strLine2.length()) < 0 || map.size() > 64) {
                    throw new IOException();
                }
                map.put(strLine2.substring(0, iIndexOf).toLowerCase(Locale.US), strLine2.substring(iIndexOf + 1).trim());
            } else {
                if (str.equals(map.get("host"))) {
                    if (strLine.startsWith("GET " + str2)) {
                        if (strLine.equals("GET " + str2 + " HTTP/1.1")) {
                            header("HTTP/1.0 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\nCache-Control: private, no-store\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src ws://" + str + "; frame-ancestors 'none'; base-uri 'none'");
                            Throwable th = null;
                            try {
                                InputStream inputStreamOpen = asset.open();
                                try {
                                    byte[] bArr = new byte[32768];
                                    while (true) {
                                        int i = inputStreamOpen.read(bArr);
                                        if (i == -1) {
                                            break;
                                        }
                                        this.out.write(bArr, 0, i);
                                    }
                                    if (inputStreamOpen != null) {
                                        inputStreamOpen.close();
                                    }
                                    return false;
                                } catch (Throwable th2) {
                                    if (inputStreamOpen != null) {
                                        inputStreamOpen.close();
                                    }
                                    throw th2;
                                }
                            } catch (Throwable th3) {
                                if (0 == 0) {
                                    throw th3;
                                }
                                if (null == th3) {
                                    throw null;
                                }
                                th.addSuppressed(th3);
                                throw null;
                            }
                        }
                        String str3 = (String) map.get("sec-websocket-key");
                        if (strLine.equals("GET " + str2 + "race HTTP/1.1")) {
                            if (("http://" + str).equals(map.get("origin")) && "websocket".equalsIgnoreCase((String) map.get("upgrade")) && "13".equals(map.get("sec-websocket-version")) && str3 != null && str3.matches("[a-zA-Z0-9+/]{22}==")) {
                                try {
                                    header("HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: " + base64(MessageDigest.getInstance("SHA-1").digest((String.valueOf(str3) + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.US_ASCII))));
                                    return true;
                                } catch (NoSuchAlgorithmException e) {
                                    throw new IOException(e);
                                }
                            }
                        }
                        header("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0");
                        return false;
                    }
                }
                header("HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0");
                return false;
            }
        }
    }

    private static String base64(byte[] bArr) {
        StringBuilder sb = new StringBuilder();
        int i = 0;
        int i2 = 0;
        for (byte b : bArr) {
            i = (i << 8) | (b & 255);
            i2 += 8;
            while (i2 >= 6) {
                i2 -= 6;
                sb.append("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".charAt((i >>> i2) & 63));
            }
        }
        if (i2 > 0) {
            sb.append("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".charAt((i << (6 - i2)) & 63));
        }
        while (sb.length() % 4 != 0) {
            sb.append('=');
        }
        return sb.toString();
    }

    synchronized void frame(int i, byte[] bArr) throws IOException {
        int length = bArr.length;
        this.out.writeByte(i | 128);
        if (length < 126) {
            this.out.writeByte(length);
        } else {
            this.out.writeByte(126);
            this.out.writeShort(length);
        }
        this.out.write(bArr);
    }

    void send(String str) throws IOException {
        frame(1, str.getBytes(StandardCharsets.UTF_8));
    }

    String receive() throws IOException {
        int unsignedByte = this.in.readUnsignedByte();
        int unsignedByte2 = this.in.readUnsignedByte();
        if ((unsignedByte & 240) != 128 || (unsignedByte2 & 128) == 0) {
            throw new IOException();
        }
        int i = unsignedByte & 15;
        int unsignedShort = unsignedByte2 & 127;
        if (unsignedShort == 127 || (i >= 8 && unsignedShort >= 126)) {
            throw new IOException();
        }
        if (unsignedShort == 126) {
            unsignedShort = this.in.readUnsignedShort();
        }
        if (unsignedShort > 384) {
            throw new IOException();
        }
        byte[] bArr = new byte[4];
        byte[] bArr2 = new byte[unsignedShort];
        this.in.readFully(bArr);
        this.in.readFully(bArr2);
        for (int i2 = 0; i2 < unsignedShort; i2++) {
            bArr2[i2] = (byte) (bArr2[i2] ^ bArr[i2 & 3]);
        }
        if (i == 9) {
            frame(10, bArr2);
            return "";
        }
        if (i == 10) {
            return "";
        }
        if (i == 8) {
            frame(8, bArr2);
            throw new EOFException();
        }
        if (i != 1) {
            throw new IOException();
        }
        return new String(bArr2, StandardCharsets.UTF_8);
    }
}
