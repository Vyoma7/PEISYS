package main

import "testing"

func TestCan(t *testing.T) {
	cases := []struct {
		role, perm string
		want       bool
	}{
		{"super_admin", "stock:write", true}, {"auditor", "stock:write", false}, {"auditor", "stock:read", true},
		{"inventory_manager", "warehouses:write", false}, {"unknown", "products:read", false},
	}
	for _, c := range cases {
		if got := can(c.role, c.perm); got != c.want {
			t.Errorf("can(%s,%s)=%v want %v", c.role, c.perm, got, c.want)
		}
	}
}
