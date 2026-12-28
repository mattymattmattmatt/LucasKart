package au.longbaygames.lucaskart;

import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.SecureRandom;
import java.util.Collections;
import java.util.Iterator;
import java.util.LinkedList;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

final class Wire {
    static final int PORT = 37982;
    static final String VERSION = "LKW28/";
    private final BrowserPeer.Asset asset;
    private volatile boolean ended;
    private final BlockingQueue<String> events;
    private volatile boolean hosting;
    private final Set<Socket> incoming;
    private volatile ServerSocket listener;
    private final Inet4Address local;
    private volatile boolean locked;
    private final Map<String, Long> misses;
    private final ConcurrentMap<Integer, Peer> peers;
    private final Semaphore pending;
    private String pin;
    private final int prefix;
    private String root;
    private final AtomicInteger serial;

    Wire(Inet4Address inet4Address, int i) {
        this(inet4Address, i, null);
    }

    Wire(Inet4Address inet4Address, int i, BrowserPeer.Asset asset) {
        this.peers = new ConcurrentHashMap();
        this.events = new ArrayBlockingQueue(384);
        this.pending = new Semaphore(10);
        this.serial = new AtomicInteger();
        this.incoming = Collections.newSetFromMap(new ConcurrentHashMap());
        this.misses = new ConcurrentHashMap();
        this.local = inet4Address;
        this.prefix = i;
        this.asset = asset;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public boolean onLink(InetAddress inetAddress) {
        if (!(inetAddress instanceof Inet4Address) || inetAddress.equals(this.local) || inetAddress.isMulticastAddress() || inetAddress.isAnyLocalAddress()) {
            return false;
        }
        byte[] address = this.local.getAddress();
        byte[] address2 = inetAddress.getAddress();
        for (int i = 0; i < Math.max(8, this.prefix); i++) {
            int i2 = i / 8;
            if (((address2[i2] ^ address[i2]) & (128 >> (i % 8))) != 0) {
                return false;
            }
        }
        return true;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void event(int i, String str) {
        if (this.ended) {
            return;
        }
        if (this.events.offer(String.valueOf(i) + ":" + str + "\n")) {
            return;
        }
        this.events.clear();
        this.events.offer("0:!overflow\n");
        close();
    }

    String drain() {
        String strPoll;
        StringBuilder sb = new StringBuilder();
        while (sb.length() < 65536 && (strPoll = this.events.poll()) != null) {
            sb.append(strPoll);
        }
        return sb.toString();
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void worker(Runnable runnable) {
        new Thread(runnable, "Kart LAN").start();
    }

    void host() {
        this.hosting = true;
        worker(new Runnable() { // from class: au.longbaygames.lucaskart.Wire.1
            @Override // java.lang.Runnable
            public void run() {
                // try-with-resources in the original; the decompiler could not rebuild it.
                try (ServerSocket serverSocket = new ServerSocket()) {
                    Wire.this.listener = serverSocket;
                    if (Wire.this.ended) {
                        return;
                    }
                    serverSocket.setReuseAddress(true);
                    serverSocket.bind(new InetSocketAddress(Wire.this.local, Wire.PORT), 10);
                    Wire.this.pin = String.valueOf(new SecureRandom().nextInt(9000) + 1000);
                    Wire.this.root = "/r/" + UUID.randomUUID().toString().replace("-", "").substring(0, 20) + "/";
                    Wire.this.event(0, "!room " + Wire.this.local.getHostAddress() + " " + Wire.this.pin + (Wire.this.asset != null ? " " + Wire.this.root : ""));
                    while (!Wire.this.ended) {
                        final Socket socketAccept = serverSocket.accept();
                        if (Wire.this.onLink(socketAccept.getInetAddress()) && Wire.this.pending.tryAcquire()) {
                            Wire.this.incoming.add(socketAccept);
                            Wire.this.worker(new Runnable() {
                                @Override // java.lang.Runnable
                                public void run() {
                                    try {
                                        if (!Wire.this.ended) {
                                            Wire.this.handshake(socketAccept);
                                        } else {
                                            Wire.shut(socketAccept);
                                        }
                                    } finally {
                                        Wire.this.incoming.remove(socketAccept);
                                        Wire.this.pending.release();
                                    }
                                }
                            });
                        } else {
                            socketAccept.close();
                        }
                    }
                } catch (IOException | SecurityException unused) {
                    if (!Wire.this.ended) {
                        Wire.this.event(0, "!busy");
                    }
                }
            }
        });
    }

    private synchronized boolean admit(Peer peer, String str) throws IOException {
        String hostAddress = peer.socket.getInetAddress().getHostAddress();
        if (!str.startsWith(VERSION)) {
            peer.write("!version");
            return false;
        }
        Long l = this.misses.get(hostAddress);
        if (l != null && l.longValue() > System.nanoTime()) {
            peer.write("!wait");
            return false;
        }
        if (!str.equals(VERSION + this.pin)) {
            if (this.misses.size() > 128) {
                this.misses.clear();
            }
            this.misses.put(hostAddress, Long.valueOf(System.nanoTime() + 1500000000));
            peer.write("!pin");
            return false;
        }
        if (!this.locked && !this.ended && this.peers.size() < 7) {
            peer.write(VERSION + peer.id);
            this.peers.put(Integer.valueOf(peer.id), peer);
            event(peer.id, "!in");
            return true;
        }
        peer.write("!full");
        return false;
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void handshake(Socket socket) {
        try {
            Peer peer = new Peer(this.serial.incrementAndGet(), socket);
            peer.in.mark(4);
            int unsignedByte = peer.in.readUnsignedByte();
            peer.in.reset();
            if (unsignedByte == 71 && this.asset != null) {
                peer.browser = new BrowserPeer(peer.in, peer.out);
                if (!peer.browser.upgrade(String.valueOf(this.local.getHostAddress()) + ":37982", this.root, this.asset)) {
                    shut(socket);
                    return;
                }
            } else if (unsignedByte != 0) {
                throw new IOException();
            }
            if (admit(peer, peer.read())) {
                peer.start();
                return;
            }
        } catch (IOException unused) {
        }
        shut(socket);
    }

    void join(final String str) {
        worker(new Runnable() { // from class: au.longbaygames.lucaskart.Wire.2
            @Override // java.lang.Runnable
            public void run() {
                Socket socket = new Socket();
                try {
                    byte[] address = Wire.this.local.getAddress();
                    if (!str.matches("[0-9]{7}|[0-9]{16}")) {
                        throw new IOException();
                    }
                    for (int i = str.length() == 7 ? 3 : 0; i < 4; i++) {
                        int i2 = str.length() == 7 ? 0 : i * 3;
                        int i3 = Integer.parseInt(str.substring(i2, i2 + 3));
                        if (i3 > 255) {
                            throw new IOException();
                        }
                        address[i] = (byte) i3;
                    }
                    InetAddress byAddress = InetAddress.getByAddress(address);
                    if (!Wire.this.onLink(byAddress)) {
                        throw new IOException();
                    }
                    socket.bind(new InetSocketAddress(Wire.this.local, 0));
                    socket.connect(new InetSocketAddress(byAddress, Wire.PORT), 4000);
                    Peer peer = Wire.this.new Peer(0, socket);
                    StringBuilder sb = new StringBuilder(Wire.VERSION);
                    String str2 = str;
                    sb.append(str2.substring(str2.length() - 4));
                    peer.write(sb.toString());
                    String utf = peer.in.readUTF();
                    if (!Wire.this.ended) {
                        if (utf.matches("LKW28/[0-9]{1,9}")) {
                            Wire.this.peers.put(0, peer);
                            Wire.this.event(0, "!joined " + utf.substring(6));
                            peer.start();
                            return;
                        }
                        Wire wire = Wire.this;
                        if (!utf.matches("!(version|wait|pin|full)")) {
                            utf = "!version";
                        }
                        wire.event(0, utf);
                        Wire.shut(socket);
                        return;
                    }
                    Wire.shut(socket);
                } catch (IOException | SecurityException unused) {
                    Wire.shut(socket);
                    Wire.this.event(0, "!connect");
                }
            }
        });
    }

    void lock(boolean z) {
        this.locked = z;
    }

    void send(int i, String str, boolean z) {
        if (this.ended || str == null || str.length() > 28000) {
            return;
        }
        for (Peer peer : this.peers.values()) {
            if (i == -1 || peer.id == i) {
                peer.offer(str, z);
            }
        }
    }

    void kick(int i) {
        Peer peer = this.peers.get(Integer.valueOf(i));
        if (peer != null) {
            shut(peer.socket);
        }
    }

    void close() {
        this.ended = true;
        try {
            if (this.listener != null) {
                this.listener.close();
            }
        } catch (IOException unused) {
        }
        Iterator<Socket> it = this.incoming.iterator();
        while (it.hasNext()) {
            shut(it.next());
        }
        Iterator<Peer> it2 = this.peers.values().iterator();
        while (it2.hasNext()) {
            shut(it2.next().socket);
        }
    }

    private final class Peer {
        BrowserPeer browser;
        final LinkedList<String> control = new LinkedList<>();
        String fresh;
        final int id;
        final DataInputStream in;
        final DataOutputStream out;
        final Socket socket;

        void write(String str) throws IOException {
            BrowserPeer browserPeer = this.browser;
            if (browserPeer == null) {
                this.out.writeUTF(str);
            } else {
                browserPeer.send(str);
            }
        }

        String read() throws IOException {
            BrowserPeer browserPeer = this.browser;
            return browserPeer == null ? this.in.readUTF() : browserPeer.receive();
        }

        Peer(int i, Socket socket) throws IOException {
            this.id = i;
            this.socket = socket;
            socket.setTcpNoDelay(true);
            socket.setSoTimeout(4200);
            this.in = new DataInputStream(new BufferedInputStream(socket.getInputStream()));
            this.out = new DataOutputStream(socket.getOutputStream());
        }

        synchronized void offer(String str, boolean z) {
            try {
                if (z) {
                    this.fresh = str;
                } else if (this.control.size() < 24) {
                    this.control.add(str);
                } else {
                    Wire.shut(this.socket);
                }
                notifyAll();
            } catch (Throwable th) {
                throw th;
            }
        }

        synchronized String take() throws InterruptedException {
            if (this.control.isEmpty() && this.fresh == null) {
                wait(900L);
            }
            if (!this.control.isEmpty()) {
                return this.control.removeFirst();
            }
            String str = this.fresh;
            this.fresh = null;
            if (str == null) {
                str = "";
            }
            return str;
        }

        void start() {
            Wire.this.worker(new Runnable() { // from class: au.longbaygames.lucaskart.Wire.Peer.1
                @Override // java.lang.Runnable
                public void run() {
                    while (!Wire.this.ended && !Peer.this.socket.isClosed()) {
                        try {
                            Peer peer = Peer.this;
                            peer.write(peer.take());
                        } catch (IOException | InterruptedException unused) {
                        } catch (Throwable th) {
                            Wire.shut(Peer.this.socket);
                            throw th;
                        }
                    }
                    Wire.shut(Peer.this.socket);
                }
            });
            Wire.this.worker(new Runnable() { // from class: au.longbaygames.lucaskart.Wire.Peer.2
                @Override // java.lang.Runnable
                public void run() {
                    try {
                        Peer.this.socket.setSoTimeout(8500);
                        long jNanoTime = System.nanoTime();
                        int i = 0;
                        while (!Wire.this.ended) {
                            String str = Peer.this.read();
                            if (System.nanoTime() - jNanoTime > 1000000000) {
                                jNanoTime = System.nanoTime();
                                i = 0;
                            }
                            i++;
                            if (i > 150) {
                                break;
                            }
                            if (str.length() > (Wire.this.hosting ? 384 : 28000)) {
                                break;
                            }
                            if (!str.isEmpty()) {
                                if (str.charAt(0) != '[' || str.indexOf(10) >= 0 || str.indexOf(13) >= 0) {
                                    break;
                                }
                                Wire.this.event(Peer.this.id, str);
                            }
                        }
                    } catch (IOException unused) {
                    } finally {
                        Wire.shut(Peer.this.socket);
                        Wire.this.peers.remove(Integer.valueOf(Peer.this.id), Peer.this);
                        Wire.this.event(Peer.this.id, "!out");
                    }
                }
            });
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public static void shut(Socket socket) {
        try {
            socket.close();
        } catch (IOException unused) {
        }
    }
}
