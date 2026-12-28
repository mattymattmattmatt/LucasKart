package au.longbaygames.lucaskart;

import android.app.Activity;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public final class KartActivity extends Activity implements InputManager.InputDeviceListener {
    private static final String URL = "file:///android_asset/LucasKart.html";
    private WebView game;
    private InputManager inputs;
    private LanBridge lan;
    private final Pad[] pads;
    private boolean ready;
    private final Pad remote;

    private int button(int i) {
        if (i == 66) {
            return 0;
        }
        if (i == 82 || i == 108) {
            return 9;
        }
        if (i == 96) {
            return 0;
        }
        if (i == 97) {
            return 1;
        }
        if (i == 99) {
            return 2;
        }
        if (i == 100) {
            return 3;
        }
        switch (i) {
            case 19:
                return 12;
            case 20:
                return 13;
            case 21:
                return 14;
            case 22:
                return 15;
            case 23:
                return 0;
            default:
                switch (i) {
                    case 102:
                        return 4;
                    case 103:
                        return 5;
                    case 104:
                        return 6;
                    case 105:
                        return 7;
                    case 106:
                        return 10;
                    default:
                        return -1;
                }
        }
    }

    public KartActivity() {
        Pad pad = null;
        this.pads = new Pad[]{new Pad(pad), new Pad(pad), new Pad(pad), new Pad(pad)};
        this.remote = new Pad(pad);
    }

    private static final class Pad {
        float brake;
        int hat;
        int id;
        int keys;
        float steer;
        float throttle;
        float vertical;

        private Pad() {
            this.id = -1;
        }

        /* synthetic */ Pad(Pad pad) {
            this();
        }

        void reset() {
            this.hat = 0;
            this.keys = 0;
            this.brake = 0.0f;
            this.throttle = 0.0f;
            this.vertical = 0.0f;
            this.steer = 0.0f;
        }
    }

    @Override // android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        getWindow().addFlags(128);
        this.inputs = (InputManager) getSystemService("input");
        this.game = new WebView(this);
        LanBridge lanBridge = new LanBridge(this);
        this.lan = lanBridge;
        this.game.addJavascriptInterface(lanBridge, "KartLan");
        this.game.setBackgroundColor(-15721417);
        setContentView(this.game);
        WebSettings settings = this.game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        this.game.setWebViewClient(new WebViewClient() { // from class: au.longbaygames.lucaskart.KartActivity.1
            @Override // android.webkit.WebViewClient
            public boolean shouldOverrideUrlLoading(WebView webView, String str) {
                return !KartActivity.URL.equals(str);
            }

            @Override // android.webkit.WebViewClient
            public void onPageFinished(WebView webView, String str) {
                KartActivity.this.ready = KartActivity.URL.equals(str);
                KartActivity.this.refreshPads();
            }
        });
        this.game.requestFocus();
        this.game.loadUrl(URL);
    }

    @Override // android.app.Activity, android.view.Window.Callback
    public void onWindowFocusChanged(boolean z) {
        super.onWindowFocusChanged(z);
        if (z) {
            getWindow().getDecorView().setSystemUiVisibility(4358);
        } else {
            clearPad();
        }
    }

    private boolean isController(InputDevice inputDevice) {
        if (inputDevice != null && !inputDevice.isVirtual()) {
            if (inputDevice.supportsSource(16777232) && inputDevice.getMotionRange(0) != null && inputDevice.getMotionRange(1) != null) {
                return true;
            }
            if (!inputDevice.supportsSource(1025)) {
                return false;
            }
            boolean[] zArrHasKeys = inputDevice.hasKeys(96, 97);
            if (zArrHasKeys[0] && zArrHasKeys[1]) {
                return true;
            }
        }
        return false;
    }

    private Pad controller(int i) {
        if (i < 0) {
            return null;
        }
        for (Pad pad : this.pads) {
            if (pad.id == i) {
                return pad;
            }
        }
        return null;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void refreshPads() {
        for (Pad pad : this.pads) {
            if (pad.id >= 0 && !isController(this.inputs.getInputDevice(pad.id))) {
                pad.reset();
                pad.id = -1;
            }
        }
        for (int i : this.inputs.getInputDeviceIds()) {
            if (i >= 0 && controller(i) == null && isController(this.inputs.getInputDevice(i))) {
                for (Pad pad2 : this.pads) {
                    if (pad2.id < 0) {
                        pad2.id = i;
                        break;
                    }
                }
            }
        }
        if (this.ready) {
            this.game.evaluateJavascript("if(typeof padsChanged==='function')padsChanged(" + this.pads[0].id + "," + this.pads[1].id + "," + this.pads[2].id + "," + this.pads[3].id + ")", null);
            for (Pad pad3 : this.pads) {
                if (pad3.id >= 0) {
                    send(pad3);
                }
            }
        }
    }

    private void send(Pad pad) {
        if (this.ready) {
            this.game.evaluateJavascript("if(typeof padEvent==='function')padEvent(" + pad.id + "," + (pad.keys | pad.hat) + "," + pad.steer + "," + pad.vertical + "," + pad.throttle + "," + pad.brake + ")", null);
        }
    }

    private void clearPad() {
        for (Pad pad : this.pads) {
            pad.reset();
        }
        this.remote.reset();
        if (this.ready) {
            this.game.evaluateJavascript("if(typeof padReset==='function')padReset()", null);
        }
    }

    @Override // android.app.Activity, android.view.Window.Callback
    public boolean dispatchKeyEvent(KeyEvent keyEvent) {
        int iButton = button(keyEvent.getKeyCode());
        if (iButton < 0) {
            return super.dispatchKeyEvent(keyEvent);
        }
        Pad padController = controller(keyEvent.getDeviceId());
        if (padController == null && isController(keyEvent.getDevice())) {
            refreshPads();
            padController = controller(keyEvent.getDeviceId());
            if (padController == null) {
                return true;
            }
        }
        if (padController == null) {
            padController = this.remote;
        }
        if (keyEvent.getRepeatCount() > 0 && keyEvent.getAction() == 0) {
            return true;
        }
        if (keyEvent.getAction() == 0) {
            padController.keys |= 1 << iButton;
        } else {
            padController.keys &= ~(1 << iButton);
        }
        send(padController);
        return true;
    }

    private float axis(MotionEvent motionEvent, int i) {
        return Math.round(Math.min(1.0f, Math.max(-1.0f, motionEvent.getAxisValue(i))) * 128.0f) / 128.0f;
    }

    @Override // android.app.Activity, android.view.Window.Callback
    public boolean dispatchGenericMotionEvent(MotionEvent motionEvent) {
        int i;
        if (!motionEvent.isFromSource(16777232) || motionEvent.getAction() != 2) {
            return super.dispatchGenericMotionEvent(motionEvent);
        }
        Pad padController = controller(motionEvent.getDeviceId());
        if (padController == null) {
            return super.dispatchGenericMotionEvent(motionEvent);
        }
        int i2 = 0;
        float fAxis = axis(motionEvent, 0);
        float fAxis2 = axis(motionEvent, 1);
        float fAxis3 = axis(motionEvent, 15);
        float fAxis4 = axis(motionEvent, 16);
        double d = fAxis3;
        if (d < -0.5d) {
            i = 16384;
        } else {
            i = d > 0.5d ? 32768 : 0;
        }
        double d2 = fAxis4;
        if (d2 < -0.5d) {
            i2 = 4096;
        } else if (d2 > 0.5d) {
            i2 = 8192;
        }
        int i3 = i2 | i;
        float fMax = Math.max(axis(motionEvent, 18), axis(motionEvent, 22));
        float fMax2 = Math.max(axis(motionEvent, 17), axis(motionEvent, 23));
        if (padController.steer != fAxis || padController.vertical != fAxis2 || padController.hat != i3 || padController.throttle != fMax || padController.brake != fMax2) {
            padController.steer = fAxis;
            padController.vertical = fAxis2;
            padController.hat = i3;
            padController.throttle = fMax;
            padController.brake = fMax2;
            send(padController);
        }
        return true;
    }

    @Override // android.app.Activity
    public void onBackPressed() {
        if (this.ready) {
            this.game.evaluateJavascript("(function(){if(typeof padBack!=='function'||(state==='home'&&!transfer.open))return true;padBack();return false})()", new ValueCallback<String>() { // from class: au.longbaygames.lucaskart.KartActivity.2
                @Override // android.webkit.ValueCallback
                public void onReceiveValue(String str) {
                    if ("true".equals(str)) {
                        KartActivity.this.finish();
                    }
                }
            });
        } else {
            finish();
        }
    }

    @Override // android.app.Activity
    protected void onResume() {
        super.onResume();
        this.game.onResume();
        this.inputs.registerInputDeviceListener(this, null);
        refreshPads();
    }

    @Override // android.app.Activity
    protected void onPause() {
        this.inputs.unregisterInputDeviceListener(this);
        clearPad();
        this.game.onPause();
        super.onPause();
    }

    @Override // android.app.Activity
    protected void onDestroy() {
        this.ready = false;
        this.lan.close();
        this.game.destroy();
        super.onDestroy();
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceRemoved(int i) {
        refreshPads();
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceAdded(int i) {
        refreshPads();
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceChanged(int i) {
        refreshPads();
    }
}
