# Pickup ordering wireframes

[Issue #5](https://github.com/Keepas3/P3_FullStackJavaSpringAngularApp/issues/5) covers the page layouts for Project Setup & Planning. Open the [editable Figma file](https://www.figma.com/design/O0P8aYfvYBDg2NoYT4b4bh?node-id=2-507) and start Present on **01 / Home**, or follow the PNG links below.

## Walk through an order

Start at [Home](home.png), choose **Order now** and browse the [menu](menu.png). Use **Add to cart** to see the [sample cart](cart.png). Select **Continue to checkout** to [choose how to check out](login-register.png).

| Customer | Review and place the order | After checkout |
| --- | --- | --- |
| Guest | [Enter an email](guest-checkout.png) and check the total. | [See the confirmation](confirmation.png). The private email link opens [tracking for that order](order-tracking.png). |
| Returning customer | [Sign in](login-register.png) and [review the order](review.png). | [See the confirmation](account-confirmation.png) and [track pickup](account-tracking.png). |
| New customer | [Create an account](register.png) and [review the order](review.png). | Open [My account](account.png) for profile details, current and previous orders, edits and cancellations. |

![Restaurant home page with an Order now button, category filters and three featured items](home.png)

## Implementation notes

- The screens use a placeholder name, sample prices and gray boxes for photos. The sample cart always shows one burger and one order of fries for $12.00. Figma links demonstrate navigation only. Forms, quantities, filters and order changes are static.
- Reuse the menu cards, cart summary, confirmation and tracking layouts. Guests see email instructions. Signed-in customers can return to their account.
- The example shows an order placed at 12:20 PM for pickup at 12:40 PM. Confirm when edits and cancellations should close and how preparation status will be updated before implementing tracking.
- These are desktop layouts at 1200 × 840. On narrow screens, stack the order summary below the form and keep the total beside the checkout action.

## Related issues

| Screens | Issues |
| --- | --- |
| Home, menu and cart | #29, #33–38, #50 |
| Sign in, register and account | #30–32, #42, #44–45 |
| Checkout and confirmation | #39–41, #46 |
| Order tracking | #43, #47 |
