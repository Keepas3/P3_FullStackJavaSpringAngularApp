package com.restaurant;

import com.restaurant.model.MenuItem;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.NoSuchElementException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@Transactional
class OrderTotalTest {
    @Autowired
    private OrderService orders;

    @Autowired
    private MenuItemRepository menu;

    private MenuItem addItem(String name, String price) {
        MenuItem item = new MenuItem();
        item.setName(name);
        item.setCategory("Test");
        item.setPrice(new BigDecimal(price));
        return menu.save(item);
    }

    @Test
    void usesCurrentMenuPricesForEachQuantity() {
        MenuItem burger = addItem("Burger", "9.99");
        MenuItem fries = addItem("Fries", "3.50");
        Map<Long, Integer> cart = Map.of(burger.getItemId(), 2, fries.getItemId(), 1);

        assertEquals(new BigDecimal("23.48"), orders.calculateTotal(cart));

        burger.setPrice(new BigDecimal("10.25"));
        menu.saveAndFlush(burger);
        assertEquals(new BigDecimal("24.00"), orders.calculateTotal(cart));
    }

    @Test
    void rejectsAnEmptyCart() {
        assertThrows(IllegalArgumentException.class, () -> orders.calculateTotal(Map.of()));
    }

    @Test
    void rejectsZeroAndNegativeQuantities() {
        assertThrows(IllegalArgumentException.class, () -> orders.calculateTotal(Map.of(1L, 0)));
        assertThrows(IllegalArgumentException.class, () -> orders.calculateTotal(Map.of(1L, -1)));
    }

    @Test
    void rejectsMissingItemsInsteadOfReturningAPartialTotal() {
        MenuItem fries = addItem("Fries", "3.50");
        Map<Long, Integer> cart = Map.of(fries.getItemId(), 1, -1L, 1);
        assertThrows(NoSuchElementException.class, () -> orders.calculateTotal(cart));
    }
}
