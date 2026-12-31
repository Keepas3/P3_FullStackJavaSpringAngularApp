# Responsive checks for #65 and fixes for #66

Run `npm start` from `frontend/`. Open the app in Chrome, turn on the device toolbar in DevTools and try 320, 390, 768, 1024 and 1440 px widths. Resize with items in the cart so the same order stays on screen.

## Keep pages consistent

- Wrap each page in one `<main>` to use the shared spacing and headings in [styles.css](../frontend/src/styles.css). The app already provides navigation.
- Use `.btn-primary` and `.btn-secondary` for actions. Keep buttons easy to tap and keyboard focus visible.
- On every page, check for sideways scrolling, clipped text and overlapping controls. Compare with the [wireframes](wireframes/README.md).

## Results

Chrome ran the Angular production build against Spring Boot and a temporary PostgreSQL database. Each viewport passed 22 layout checks. No page scrolled horizontally, and the tested controls stayed within the available width without overlapping each other.

| Viewport in CSS pixels | Layout checks |
| --- | --- |
| 320 × 568 | 22/22 |
| 390 × 844 | 22/22 |
| 768 × 1024 | 22/22 |
| 1024 × 768 | 22/22 |
| 1440 × 900 | 22/22 |

## Repeat the checks

Use a test database and a test account. These steps place pickup orders. Use Tab and Enter for the keyboard steps.

| Area | What to try |
| --- | --- |
| Home and mini cart | Add a featured item using Enter. Focus should move to Increase. Decrease to zero using Enter and check that focus returns to Add. Add the combo, then immediately open the mini cart. The popup should disappear. |
| Cart | Change the burger quantity and check the new total. Clear the cart, press Tab and use Enter on Undo. Check that the original items and quantities return. |
| Guest checkout | Try an invalid email, correct it and submit. Check the receipt and empty cart. |
| Menu | Check all 26 seeded items, filter by Drinks and add an item. Check the cart notification. |
| Sign-in and registration | Open both forms and submit empty fields. Check that errors and buttons stay visible. |
| Registered checkout | Sign in at checkout with a long email. Check for wrapping, then place the order and review the confirmation. |
| Account | Check the profile, order history, edit screen and tracking page. Leave the order unchanged. |
| Large cart | Add a combo and seven menu items. Check that the mini cart scrolls inside the screen. Open the cart, reload and verify the items are still there. |

## Fixes verified

- Long pickup details previously pushed checkout 184 px past the edge at 320 px and 114 px at 390 px. They also spilled into the summary at 768 px. They now wrap within their column.
- The mobile checkout grid can now shrink to the available width, keeping the edit-order summary inside the page margins.
- Opening the mini cart dismisses the overlapping added-item notice and preserves an available Undo.
- Homepage quantity controls retain keyboard focus when the button changes. Undo comes before footer links in the tab order.

These checks used Chrome viewports. Physical devices, on-screen keyboards and email delivery were outside this pass.
