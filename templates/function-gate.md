# Function gate (payment / delivery customization)

Based on BOD-701 `payment-reorder`.

## Input query (`src/cart_payment_methods_transform_run.graphql`)
```graphql
query CartPaymentMethodsTransformRunInput {
  paymentMethods {
    id
    name
  }
  cart {
    abTest: attribute(key: "_ticket") {
      value
    }
    deviceType: attribute(key: "_ticket_device_type") {
      value
    }
  }
}
```
Delivery customization: `cart.delivery-options.transform.run`, query `cart { deliveryGroups { deliveryOptions { handle title } } … }`.

## Run function
```js
const NO_CHANGES = { operations: [] };

export function cartPaymentMethodsTransformRun(input) {
  if (input.cart.abTest?.value !== "true") {
    return NO_CHANGES;
  }
  const device = input.cart.deviceType?.value; // only if the task needs it

  // Real names as checkout reports them (check the function logs, then match on fragments).
  console.log("payment methods: " + JSON.stringify(input.paymentMethods.map((m) => m.name)));

  // Case-insensitive fragments, all languages (GGL style).
  const HIDE = ["kauf auf rechnung", "invoice"];

  // Hide:    { paymentMethodHide: { paymentMethodId } }
  // Rename:  { paymentMethodRename: { paymentMethodId, name } }
  // Reorder: { paymentMethodMove: { paymentMethodId, index } } - see GGL reorder-payment-method
  // Delivery equivalents: deliveryOptionHide / deliveryOptionRename / deliveryOptionMove (deliveryOptionHandle)
  const operations = input.paymentMethods
    .filter((method) => HIDE.some((fragment) => method.name.toLowerCase().includes(fragment)))
    .map((method) => ({ paymentMethodHide: { paymentMethodId: method.id } }));

  return operations.length ? { operations } : NO_CHANGES;
}
```

## Price test (Cart Transform, line item property)
The A/B test adds the property when adding to cart (`properties: { "_TICKET": "<price>" }`). Input query: `cart { lines { id cost { amountPerQuantity { amount currencyCode } } attribute(key: "_TICKET") { value } } } localization { country { isoCode } }`. Gate on country + currency + property, then `lineUpdate: { cartLineId, price: { adjustment: { fixedPricePerUnit: { amount } } } }`. See POP-478 / POP-519 / CHE-435. Activate with `cartTransformCreate(functionId: "…")`.
After editing the query run `shopify app function typegen`. Test fixtures: attribute missing, `"true"`, wrong value, method not present.

## Activation (Admin GraphQL)
```graphql
query { shopifyFunctions(first: 25) { nodes { id title apiType app { title } } } }

mutation {
  paymentCustomizationCreate(paymentCustomization: {
    title: "TICKET - A/B test"
    enabled: true
    functionId: "FUNCTION_ID"
  }) {
    paymentCustomization { id }
    userErrors { field message }
  }
}
```
Delivery: `deliveryCustomizationCreate(deliveryCustomization: {…})`. Turn off after the test: `paymentCustomizationUpdate(id:, paymentCustomization: { enabled: false })` or `paymentCustomizationDelete(id:)`.
