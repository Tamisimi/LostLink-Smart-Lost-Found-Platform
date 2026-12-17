package com.lostlink.location;

import com.lostlink.location.util.GeoDistanceUtil;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class GeoDistanceUtilTest {

    @Test
    void haversineKm_samePoint_returnsZero() {
        double distance = GeoDistanceUtil.haversineKm(21.0285, 105.8542, 21.0285, 105.8542);
        assertThat(distance).isCloseTo(0.0, within(0.001));
    }

    @Test
    void haversineKm_hanoiToHoChiMinh_returnsExpectedDistance() {
        // Approximate great-circle distance between Hanoi and HCMC is ~1138 km
        double distance = GeoDistanceUtil.haversineKm(21.0285, 105.8542, 10.8231, 106.6297);
        assertThat(distance).isBetween(1130.0, 1160.0);
    }
}
