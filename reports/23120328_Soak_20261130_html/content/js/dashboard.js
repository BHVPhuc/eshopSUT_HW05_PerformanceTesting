/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9996891996891997, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.9993991782308707, 500, 1500, "01_Login"], "isController": true}, {"data": [0.9998059759410167, 500, 1500, "GET /api/products/5"], "isController": false}, {"data": [0.9997089639115251, 500, 1500, "GET /api/products/4"], "isController": false}, {"data": [0.9997671530580565, 500, 1500, "02_ProductDetail"], "isController": true}, {"data": [0.9999029691441879, 500, 1500, "GET /api/products/3"], "isController": false}, {"data": [0.9998059382883757, 500, 1500, "GET /api/products/2"], "isController": false}, {"data": [0.9996110160261398, 500, 1500, "04_Checkout"], "isController": true}, {"data": [0.9996690804329207, 500, 1500, "05_OrderHistory"], "isController": true}, {"data": [0.9996119518820333, 500, 1500, "GET /api/products/1"], "isController": false}, {"data": [0.9993991782308707, 500, 1500, "POST /api/login"], "isController": false}, {"data": [0.9996110160261398, 500, 1500, "POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "03_AddToCart"], "isController": true}, {"data": [1.0, 500, 1500, "POST /api/cart"], "isController": false}, {"data": [0.9996690804329207, 500, 1500, "GET /api/orders/my-orders"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 128702, 0, 0.0, 9.696135258193317, 0, 833, 6.0, 19.0, 65.0, 225.0, 178.80989760617973, 413.353426105301, 58.449761403816495], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["01_Login", 25798, 0, 0.0, 12.009380572137358, 1, 833, 7.0, 16.0, 26.0, 192.0, 35.83374077695795, 22.81334105783361, 9.168398519104475], "isController": true}, {"data": ["GET /api/products/5", 5154, 0, 0.0, 8.797632906480402, 0, 678, 4.0, 12.0, 18.0, 139.44999999999982, 7.174765539409008, 3.272085455960944, 1.3172421107508725], "isController": false}, {"data": ["GET /api/products/4", 5154, 0, 0.0, 8.499805975941035, 0, 607, 4.0, 12.0, 17.0, 119.0, 7.17504520946705, 3.2301717202776468, 1.3172934564255914], "isController": false}, {"data": ["02_ProductDetail", 25768, 0, 0.0, 8.760361688916468, 0, 680, 4.0, 13.0, 20.0, 162.9900000000016, 35.83931281094095, 16.14868329938511, 6.57987383638369], "isController": true}, {"data": ["GET /api/products/3", 5153, 0, 0.0, 8.928779351833864, 0, 516, 4.0, 12.0, 18.0, 145.3800000000001, 7.173023973184332, 3.138197988268146, 1.3169223700768111], "isController": false}, {"data": ["GET /api/products/2", 5153, 0, 0.0, 8.858529012225924, 0, 680, 4.0, 12.0, 18.0, 139.0, 7.167227424902673, 3.359637855423128, 1.315858160040725], "isController": false}, {"data": ["04_Checkout", 25708, 0, 0.0, 13.653959856853872, 2, 741, 8.0, 18.0, 27.0, 179.9900000000016, 35.83770710048861, 11.044173196823007, 15.400520430371717], "isController": true}, {"data": ["05_OrderHistory", 25686, 0, 0.0, 10.47189130265513, 1, 686, 6.0, 15.0, 22.0, 164.0, 35.83706316341678, 354.6188821318176, 12.36949146286889], "isController": true}, {"data": ["GET /api/products/1", 5154, 0, 0.0, 8.717112922002327, 0, 604, 4.0, 12.0, 17.0, 138.84999999999764, 7.16914679641793, 3.157505083187975, 1.3162105446548544], "isController": false}, {"data": ["POST /api/login", 25798, 0, 0.0, 12.009341809442576, 1, 833, 7.0, 16.0, 26.0, 192.0, 35.842453258790066, 22.818887808331517, 9.17062768926074], "isController": false}, {"data": ["POST /api/checkout", 25708, 0, 0.0, 13.653959856853872, 2, 741, 8.0, 18.0, 27.0, 179.9900000000016, 35.83770710048861, 11.044173196823007, 15.400520430371717], "isController": false}, {"data": ["03_AddToCart", 25740, 0, 0.0, 3.5858585858585887, 0, 477, 2.0, 3.0, 5.0, 70.0, 35.83326256704816, 10.288065619836091, 15.06968541355469], "isController": true}, {"data": ["POST /api/cart", 25740, 0, 0.0, 3.5858585858585887, 0, 477, 2.0, 3.0, 5.0, 70.0, 35.83336233598998, 10.288094264434621, 15.06972737140222], "isController": false}, {"data": ["GET /api/orders/my-orders", 25686, 0, 0.0, 10.47189130265513, 1, 686, 6.0, 15.0, 22.0, 164.0, 35.83711316329563, 354.6193768961643, 12.36950872078625], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 128702, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
