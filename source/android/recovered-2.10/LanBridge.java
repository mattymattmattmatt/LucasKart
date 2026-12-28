package au.longbaygames.lucaskart;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.webkit.JavascriptInterface;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;

public final class LanBridge {
    private final AssetManager assets;
    private final ConnectivityManager cm;
    private volatile Wire room;

    LanBridge(Context context) {
        this.assets = context.getAssets();
        this.cm = (ConnectivityManager) context.getSystemService("connectivity");
    }

    @JavascriptInterface
    public synchronized boolean open(String str) {
        close();
        try {
            for (Network network : this.cm.getAllNetworks()) {
                NetworkCapabilities networkCapabilities = this.cm.getNetworkCapabilities(network);
                LinkProperties linkProperties = this.cm.getLinkProperties(network);
                if (networkCapabilities != null && linkProperties != null && (networkCapabilities.hasTransport(1) || networkCapabilities.hasTransport(3))) {
                    for (LinkAddress linkAddress : linkProperties.getLinkAddresses()) {
                        if (linkAddress.getAddress() instanceof Inet4Address) {
                            this.room = new Wire((Inet4Address) linkAddress.getAddress(), linkAddress.getPrefixLength(), new BrowserPeer.Asset() { // from class: au.longbaygames.lucaskart.LanBridge.1
                                @Override // au.longbaygames.lucaskart.BrowserPeer.Asset
                                public InputStream open() throws IOException {
                                    return LanBridge.this.assets.open("LucasKart.html", 2);
                                }
                            });
                            if (str.isEmpty()) {
                                this.room.host();
                            } else {
                                this.room.join(str);
                            }
                            return true;
                        }
                    }
                }
            }
        } catch (RuntimeException unused) {
            close();
        }
        return false;
    }

    @JavascriptInterface
    public void send(int i, String str, boolean z) {
        Wire wire = this.room;
        if (wire != null) {
            wire.send(i, str, z);
        }
    }

    @JavascriptInterface
    public String drain() {
        Wire wire = this.room;
        return wire == null ? "" : wire.drain();
    }

    @JavascriptInterface
    public void lock(boolean z) {
        Wire wire = this.room;
        if (wire != null) {
            wire.lock(z);
        }
    }

    @JavascriptInterface
    public void kick(int i) {
        Wire wire = this.room;
        if (wire != null) {
            wire.kick(i);
        }
    }

    @JavascriptInterface
    public synchronized void close() {
        if (this.room != null) {
            this.room.close();
        }
        this.room = null;
    }
}
