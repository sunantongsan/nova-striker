package com.sunantongsan.novastriker;

public class PatchLaunchGateTest {
    public static void main(String[] args) {
        for (boolean baseFirst : new boolean[]{true, false}) {
            PatchLaunchGate gate = new PatchLaunchGate();
            if (gate.ready(baseFirst) || gate.ready(baseFirst) || gate.hasStarted())
                throw new AssertionError("One patch channel opened the base early");
            if (!gate.ready(!baseFirst) || !gate.hasStarted())
                throw new AssertionError("Both channels prepared but launch was blocked");
            if (gate.ready(baseFirst) || gate.ready(!baseFirst))
                throw new AssertionError("A repeated callback opened the base twice");
        }
    }
}
