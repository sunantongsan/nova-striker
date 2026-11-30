package com.sunantongsan.novastriker;

/** Owned by the UI thread. Only the second prepared channel may open the game. */
final class PatchLaunchGate {
    private boolean baseReady, menusReady, started;

    boolean hasStarted() {
        return started;
    }

    boolean ready(boolean base) {
        if (base) baseReady = true;
        else menusReady = true;
        if (started || !baseReady || !menusReady) return false;
        started = true;
        return true;
    }
}
