<?php
/**
 * Plugin Name: Begejstring Booking Checkout
 * Description: Modtager book.begejstring.dk checkout-tokens og sender kunder til WooCommerce-kurven (OnPay).
 * Version: 1.0.0
 * Author: Begejstring
 * Requires PHP: 7.4
 * Requires at least: 6.0
 */

if (!defined('ABSPATH')) {
    exit;
}

define('BEGEJSTRING_CHECKOUT_OPTION_KEY', 'begejstring_checkout_settings');

function begejstring_checkout_default_settings(): array
{
    return [
        'api_base' => 'https://book.begejstring.dk',
        'api_secret' => '',
    ];
}

function begejstring_checkout_settings(): array
{
    $saved = get_option(BEGEJSTRING_CHECKOUT_OPTION_KEY, []);
    if (!is_array($saved)) {
        $saved = [];
    }
    return array_merge(begejstring_checkout_default_settings(), $saved);
}

add_action('admin_menu', function () {
    add_options_page(
        'Begejstring Checkout',
        'Begejstring Checkout',
        'manage_options',
        'begejstring-checkout',
        'begejstring_checkout_render_settings_page'
    );
});

add_action('admin_init', function () {
    register_setting(BEGEJSTRING_CHECKOUT_OPTION_KEY, BEGEJSTRING_CHECKOUT_OPTION_KEY, [
        'type' => 'array',
        'sanitize_callback' => function ($input) {
            $out = begejstring_checkout_default_settings();
            if (is_array($input)) {
                $out['api_base'] = esc_url_raw(rtrim((string) ($input['api_base'] ?? $out['api_base']), '/'));
                $out['api_secret'] = sanitize_text_field((string) ($input['api_secret'] ?? ''));
            }
            return $out;
        },
    ]);
});

function begejstring_checkout_render_settings_page(): void
{
    if (!current_user_can('manage_options')) {
        return;
    }
    $settings = begejstring_checkout_settings();
    ?>
    <div class="wrap">
        <h1>Begejstring Checkout</h1>
        <form method="post" action="options.php">
            <?php settings_fields(BEGEJSTRING_CHECKOUT_OPTION_KEY); ?>
            <table class="form-table" role="presentation">
                <tr>
                    <th scope="row"><label for="begejstring_api_base">Booking API (base URL)</label></th>
                    <td>
                        <input name="<?php echo esc_attr(BEGEJSTRING_CHECKOUT_OPTION_KEY); ?>[api_base]" type="url" id="begejstring_api_base" value="<?php echo esc_attr($settings['api_base']); ?>" class="regular-text" />
                        <p class="description">Fx https://book.begejstring.dk</p>
                    </td>
                </tr>
                <tr>
                    <th scope="row"><label for="begejstring_api_secret">API hemmelighed</label></th>
                    <td>
                        <input name="<?php echo esc_attr(BEGEJSTRING_CHECKOUT_OPTION_KEY); ?>[api_secret]" type="password" id="begejstring_api_secret" value="<?php echo esc_attr($settings['api_secret']); ?>" class="regular-text" autocomplete="new-password" />
                        <p class="description">Samme værdi som WOOCOMMERCE_API_SECRET på Vercel.</p>
                    </td>
                </tr>
            </table>
            <?php submit_button(); ?>
        </form>
    </div>
    <?php
}

function begejstring_checkout_fetch_payload(string $token): ?array
{
    $settings = begejstring_checkout_settings();
    if (empty($settings['api_secret']) || empty($settings['api_base'])) {
        return null;
    }

    $url = $settings['api_base'] . '/api/woocommerce/checkout/' . rawurlencode($token);

    $response = wp_remote_get($url, [
        'timeout' => 20,
        'headers' => [
            'Authorization' => 'Bearer ' . $settings['api_secret'],
            'Accept' => 'application/json',
        ],
    ]);

    if (is_wp_error($response)) {
        return null;
    }

    $code = (int) wp_remote_retrieve_response_code($response);
    if ($code < 200 || $code >= 300) {
        return null;
    }

    $body = json_decode((string) wp_remote_retrieve_body($response), true);
    return is_array($body) ? $body : null;
}

function begejstring_checkout_notify_booking_app(array $payload, int $order_id): void
{
    $settings = begejstring_checkout_settings();
    if (empty($settings['api_secret']) || empty($settings['api_base'])) {
        return;
    }

    $token = (string) ($payload['checkoutToken'] ?? '');
    if ($token === '') {
        return;
    }

    $woo_subscription_id = null;
    if (function_exists('wcs_get_subscriptions_for_order')) {
        $subs = wcs_get_subscriptions_for_order($order_id, ['order_type' => 'any']);
        if (!empty($subs)) {
            $first = reset($subs);
            if (is_object($first) && method_exists($first, 'get_id')) {
                $woo_subscription_id = (string) $first->get_id();
            }
        }
    }

    $body = [
        'event' => 'order.completed',
        'checkoutToken' => $token,
        'wooOrderId' => (string) $order_id,
        'wooSubscriptionId' => $woo_subscription_id,
    ];

    wp_remote_post($settings['api_base'] . '/api/woocommerce/webhook', [
        'timeout' => 20,
        'headers' => [
            'Authorization' => 'Bearer ' . $settings['api_secret'],
            'Content-Type' => 'application/json',
        ],
        'body' => wp_json_encode($body),
    ]);
}

add_action('template_redirect', function () {
    if (!isset($_GET['begejstring_checkout'])) {
        return;
    }

    if (!function_exists('WC')) {
        wp_die('WooCommerce er ikke aktivt.');
    }

    $token = sanitize_text_field(wp_unslash((string) $_GET['begejstring_checkout']));
    if ($token === '') {
        wp_die('Ugyldigt checkout-link.');
    }

    $payload = begejstring_checkout_fetch_payload($token);
    if (!$payload || empty($payload['wooProductId'])) {
        wp_die('Checkout-sessionen kunne ikke indlæses. Prøv at starte bookingen igen fra book.begejstring.dk.');
    }

    WC()->cart->empty_cart();

    $product_id = (int) $payload['wooProductId'];
    $amount_dkk = isset($payload['amountDkk']) ? (float) $payload['amountDkk'] : 0.0;

    $product = function_exists('wc_get_product') ? wc_get_product($product_id) : null;
    if (!$product || !is_object($product)) {
        wp_die(
            sprintf(
                'Booking-produktet (ID %d) findes ikke i WooCommerce. Sæt WOOCOMMERCE_PRODUCT_ID_BOOKING på Vercel til et simpelt, virtuelt produkt (fx «aftale») og genudgiv.',
                $product_id
            )
        );
    }
    if (!$product->is_purchasable()) {
        wp_die(
            sprintf(
                'Booking-produktet «%s» (ID %d) kan ikke købes. Brug et simpelt virtuelt produkt — ikke et abonnementsprodukt. Tjek status «Udgivet» og at det er på lager.',
                esc_html($product->get_name()),
                $product_id
            )
        );
    }

    $cart_item_data = [
        'begejstring_checkout_token' => (string) ($payload['checkoutToken'] ?? $token),
        'begejstring_kind' => (string) ($payload['kind'] ?? ''),
        'begejstring_booking_id' => (string) ($payload['bookingId'] ?? ''),
        'begejstring_custom_price' => $amount_dkk,
        'begejstring_title' => (string) ($payload['title'] ?? ''),
    ];

    $added = WC()->cart->add_to_cart($product_id, 1, 0, [], $cart_item_data);
    if (!$added) {
        wp_die(
            sprintf(
                'Produktet «%s» (ID %d) kunne ikke lægges i kurven. Bekræft WOOCOMMERCE_PRODUCT_ID_BOOKING på Vercel og at produktet er simpelt/virtuelt (alle betalte bookinger — også kun ekstra timer — bruger samme produkt-ID).',
                esc_html($product->get_name()),
                $product_id
            )
        );
    }

  if (!empty($payload['userEmail']) && WC()->session) {
      WC()->session->set('begejstring_checkout_email', sanitize_email((string) $payload['userEmail']));
  }

    wp_safe_redirect(wc_get_checkout_url());
    exit;
});

add_filter('woocommerce_get_cart_item_from_session', function ($cart_item, $values) {
    if (isset($values['begejstring_custom_price'])) {
        $cart_item['begejstring_custom_price'] = $values['begejstring_custom_price'];
    }
    if (isset($values['begejstring_checkout_token'])) {
        $cart_item['begejstring_checkout_token'] = $values['begejstring_checkout_token'];
    }
    if (isset($values['begejstring_kind'])) {
        $cart_item['begejstring_kind'] = $values['begejstring_kind'];
    }
    if (isset($values['begejstring_booking_id'])) {
        $cart_item['begejstring_booking_id'] = $values['begejstring_booking_id'];
    }
    if (isset($values['begejstring_title'])) {
        $cart_item['begejstring_title'] = $values['begejstring_title'];
    }
    return $cart_item;
}, 10, 2);

add_action('woocommerce_before_calculate_totals', function ($cart) {
    if (is_admin() && !defined('DOING_AJAX')) {
        return;
    }
    foreach ($cart->get_cart() as $cart_item) {
        if (!isset($cart_item['begejstring_custom_price'])) {
            continue;
        }
        $price = (float) $cart_item['begejstring_custom_price'];
        if ($price > 0 && isset($cart_item['data']) && is_object($cart_item['data'])) {
            $cart_item['data']->set_price($price);
        }
    }
}, 20, 1);

add_filter('woocommerce_cart_item_name', function ($name, $cart_item) {
    if (!empty($cart_item['begejstring_title'])) {
        return esc_html((string) $cart_item['begejstring_title']);
    }
    return $name;
}, 10, 2);

add_action('woocommerce_checkout_create_order_line_item', function ($item, $cart_item_key, $values) {
    if (!empty($values['begejstring_checkout_token'])) {
        $item->add_meta_data('_begejstring_checkout_token', $values['begejstring_checkout_token'], true);
    }
    if (!empty($values['begejstring_booking_id'])) {
        $item->add_meta_data('_begejstring_booking_id', $values['begejstring_booking_id'], true);
    }
}, 10, 3);

add_action('woocommerce_checkout_create_order', function ($order) {
    if (!WC()->session) {
        return;
    }
    $email = WC()->session->get('begejstring_checkout_email');
    if ($email && is_email($email)) {
        $order->set_billing_email($email);
    }
}, 10, 1);

add_action('woocommerce_order_status_processing', 'begejstring_checkout_on_order_paid', 10, 1);
add_action('woocommerce_order_status_completed', 'begejstring_checkout_on_order_paid', 10, 1);

function begejstring_checkout_on_order_paid(int $order_id): void
{
    if (get_post_meta($order_id, '_begejstring_notified', true)) {
        return;
    }

    $order = wc_get_order($order_id);
    if (!$order) {
        return;
    }

    $token = (string) $order->get_meta('_begejstring_checkout_token');
    if ($token === '') {
        foreach ($order->get_items() as $item) {
            $token = (string) $item->get_meta('_begejstring_checkout_token');
            if ($token !== '') {
                break;
            }
        }
    }

    if ($token === '') {
        return;
    }

    $payload = [
        'checkoutToken' => $token,
        'kind' => (string) $order->get_meta('_begejstring_kind'),
        'bookingId' => (string) $order->get_meta('_begejstring_booking_id'),
    ];

    begejstring_checkout_notify_booking_app($payload, $order_id);
    update_post_meta($order_id, '_begejstring_notified', '1');
}

add_action('woocommerce_checkout_create_order', function ($order, $data) {
    foreach (WC()->cart->get_cart() as $cart_item) {
        if (!empty($cart_item['begejstring_checkout_token'])) {
            $order->update_meta_data('_begejstring_checkout_token', $cart_item['begejstring_checkout_token']);
        }
        if (!empty($cart_item['begejstring_kind'])) {
            $order->update_meta_data('_begejstring_kind', $cart_item['begejstring_kind']);
        }
        if (!empty($cart_item['begejstring_booking_id'])) {
            $order->update_meta_data('_begejstring_booking_id', $cart_item['begejstring_booking_id']);
        }
        break;
    }
}, 10, 2);