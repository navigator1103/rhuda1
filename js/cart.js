// Simple cart system for e-commerce testing
const Cart = {
  items: JSON.parse(localStorage.getItem('test_cart') || '[]'),

  add(product) {
    const existing = this.items.find(i => i.id === product.id);
    if (existing) {
      existing.qty += product.qty || 1;
    } else {
      this.items.push({ ...product, qty: product.qty || 1 });
    }
    this.save();
    this.updateUI();
    showToast(`Added "${product.name}" to cart`);

    // Fire add_to_cart event for conversion tracking
    if (window.AIMEE) {
      window.AIMEE.track('add_to_cart', {
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: product.qty || 1,
        value: product.price * (product.qty || 1),
        currency: 'USD'
      });
    }
  },

  remove(productId) {
    this.items = this.items.filter(i => i.id !== productId);
    this.save();
    this.updateUI();
  },

  clear() {
    this.items = [];
    this.save();
    this.updateUI();
  },

  getTotal() {
    return this.items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  },

  getCount() {
    return this.items.reduce((sum, item) => sum + item.qty, 0);
  },

  save() {
    localStorage.setItem('test_cart', JSON.stringify(this.items));
  },

  updateUI() {
    // Update cart count badges
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = this.getCount();
    });
    // Update cart total
    document.querySelectorAll('.cart-total').forEach(el => {
      el.textContent = '$' + this.getTotal().toFixed(2);
    });
    // Render cart items if cart page
    const cartContainer = document.getElementById('cart-items');
    if (cartContainer) this.renderCart(cartContainer);
  },

  renderCart(container) {
    if (this.items.length === 0) {
      container.innerHTML = '<p style="text-align:center;color:#6b7280;padding:2rem;">Your cart is empty</p>';
      return;
    }
    container.innerHTML = this.items.map(item => `
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
        <div>
          <strong>${item.name}</strong><br>
          <span style="color:#6b7280">$${item.price.toFixed(2)} x ${item.qty}</span>
        </div>
        <div>
          <strong>$${(item.price * item.qty).toFixed(2)}</strong>
          <button class="btn btn-danger" style="margin-left:1rem;padding:0.3rem 0.75rem;" onclick="Cart.remove('${item.id}')">Remove</button>
        </div>
      </div>
    `).join('') + `
      <div style="text-align:right;margin-top:1rem;font-size:1.25rem;">
        <strong>Total: $${this.getTotal().toFixed(2)}</strong>
      </div>
    `;
  }
};

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

document.addEventListener('DOMContentLoaded', () => Cart.updateUI());
