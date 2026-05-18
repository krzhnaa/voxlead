class NegotiationEngine:
    """
    Pure math engine. Tracks price state only.
    ALL decisions about WHEN to negotiate are made by the LLM.
    This class only handles HOW prices change and tracks state.
    """

    def __init__(self, start_price: float, min_price: float, target_price: float):
        self.start_price = float(start_price)
        self.min_price = float(min_price)
        self.target_price = float(target_price)
        self.current_price = float(start_price)
        self.negotiation_rounds = 0
        self.price_history = [float(start_price)]
        self.floor_reached = False
        self.agreed_price = None
        self.status = "ongoing"  # ongoing | agreed | rejected

    def get_state(self) -> dict:
        """Return full state dict — passed to LLM as context"""
        return {
            "current_price": self.current_price,
            "min_price": self.min_price,
            "start_price": self.start_price,
            "target_price": self.target_price,
            "negotiation_rounds": self.negotiation_rounds,
            "floor_reached": self.floor_reached,
            "price_history": self.price_history,
            "status": self.status,
            "max_discount_remaining": self.current_price - self.min_price
        }

    def apply_llm_price_decision(self, llm_suggested_price: float) -> dict:
        """
        Apply the price the LLM decided to offer.
        Enforces the hard floor — LLM cannot go below min_price.
        Returns the actual price applied.
        """
        if self.floor_reached or self.status != "ongoing":
            return {
                "applied_price": self.current_price,
                "floor_reached": True,
                "actually_changed": False
            }

        # Hard floor enforcement — override LLM if it tries to go too low
        safe_price = max(float(llm_suggested_price), self.min_price)

        # Don't go higher than current price
        safe_price = min(safe_price, self.current_price)

        actually_changed = safe_price < self.current_price

        if actually_changed:
            self.current_price = safe_price
            self.negotiation_rounds += 1
            self.price_history.append(safe_price)

            if safe_price <= self.min_price:
                self.floor_reached = True
                self.current_price = self.min_price

        return {
            "applied_price": self.current_price,
            "floor_reached": self.floor_reached,
            "actually_changed": actually_changed,
            "rounds_done": self.negotiation_rounds
        }

    def agree(self, price: float = None):
        """Mark deal as agreed at current or specified price"""
        self.agreed_price = float(price) if price else self.current_price
        # Enforce floor even on agreement
        self.agreed_price = max(self.agreed_price, self.min_price)
        self.status = "agreed"

    def reject(self):
        """Mark deal as rejected"""
        self.status = "rejected"

    def calculate_profit(self) -> dict:
        """Calculate profit metrics after call ends"""
        final = self.agreed_price if self.agreed_price else self.current_price
        return {
            "final_price": final,
            "min_price": self.min_price,
            "target_price": self.target_price,
            "start_price": self.start_price,
            "profit_above_floor": round(final - self.min_price, 2),
            "profit_above_target": round(final - self.target_price, 2),
            "total_discount_given": round(self.start_price - final, 2),
            "negotiation_rounds": self.negotiation_rounds,
            "price_history": self.price_history
        }