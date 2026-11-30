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

    var data = {"OkPercent": 99.97177533163985, "KoPercent": 0.028224668360146768};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9997171545750247, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "01_Login"], "isController": true}, {"data": [1.0, 500, 1500, "Lockout_02_WrongPass2"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/5"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/4"], "isController": false}, {"data": [1.0, 500, 1500, "02_ProductDetail"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/3"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/2"], "isController": false}, {"data": [0.998567335243553, 500, 1500, "04_Checkout"], "isController": true}, {"data": [1.0, 500, 1500, "05_OrderHistory"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/1"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_03_VerifyLocked"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_01_WrongPass1"], "isController": false}, {"data": [1.0, 500, 1500, "POST /api/login"], "isController": false}, {"data": [0.998567335243553, 500, 1500, "POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "03_AddToCart"], "isController": true}, {"data": [1.0, 500, 1500, "POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/orders/my-orders"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 3543, 1, 0.028224668360146768, 14.40135478408132, 0, 36985, 3.0, 8.0, 9.0, 14.0, 11.820954084117949, 5.392738156107994, 3.8507232848272737], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["01_Login", 718, 0, 0.0, 4.61281337047354, 1, 44, 4.0, 7.0, 8.0, 13.61999999999989, 2.3970727668496186, 1.5257982139637836, 0.6133135399556642], "isController": true}, {"data": ["Lockout_02_WrongPass2", 5, 0, 0.0, 4.6, 3, 7, 4.0, 7.0, 7.0, 7.0, 0.20981075070286603, 0.06433649972724602, 0.05470651409928245], "isController": false}, {"data": ["GET /api/products/5", 142, 0, 0.0, 2.2464788732394374, 0, 10, 2.0, 4.0, 4.0, 8.279999999999973, 0.499991197338075, 0.22802332925476665, 0.09179525888628721], "isController": false}, {"data": ["GET /api/products/4", 142, 0, 0.0, 2.4718309859154943, 1, 13, 2.0, 4.0, 5.0, 13.0, 0.4867914955468862, 0.2191512494600728, 0.08937187613556115], "isController": false}, {"data": ["02_ProductDetail", 712, 0, 0.0, 2.45365168539326, 0, 32, 2.0, 4.0, 5.0, 10.0, 2.395693135935397, 1.0794827241756393, 0.43983428667563934], "isController": true}, {"data": ["GET /api/products/3", 143, 0, 0.0, 2.4125874125874134, 1, 17, 2.0, 3.5999999999999943, 5.0, 15.240000000000009, 0.4870124341426368, 0.21306793993740358, 0.0894124390808747], "isController": false}, {"data": ["GET /api/products/2", 143, 0, 0.0, 2.7552447552447545, 1, 32, 2.0, 4.0, 5.0, 22.32000000000005, 0.48115908869141555, 0.225543322824101, 0.08833780143943956], "isController": false}, {"data": ["04_Checkout", 698, 1, 0.14326647564469913, 60.891117478510026, 3, 36985, 8.0, 10.0, 12.0, 22.00999999999999, 2.378494052061077, 0.7372063034777808, 1.0204617735029629], "isController": true}, {"data": ["05_OrderHistory", 694, 0, 0.0, 2.716138328530257, 1, 22, 2.0, 4.0, 5.0, 9.0, 2.379841983978931, 1.4220628808518738, 0.821241991823151], "isController": true}, {"data": ["GET /api/products/1", 142, 0, 0.0, 2.380281690140845, 1, 10, 2.0, 4.0, 5.0, 9.569999999999993, 0.4878115810591695, 0.21484670220477092, 0.08955915746008189], "isController": false}, {"data": ["Lockout_03_VerifyLocked", 5, 0, 0.0, 4.2, 3, 7, 3.0, 7.0, 7.0, 7.0, 0.20982836040119185, 0.0700793938058668, 0.054506195182340844], "isController": false}, {"data": ["Lockout_01_WrongPass1", 5, 0, 0.0, 15.2, 5, 44, 7.0, 44.0, 44.0, 44.0, 0.20945917640651837, 0.06422869276528005, 0.05461484384818399], "isController": false}, {"data": ["POST /api/login", 718, 0, 0.0, 4.61281337047354, 1, 44, 4.0, 7.0, 8.0, 13.61999999999989, 2.39789733125382, 1.5263230703271895, 0.6135245124887704], "isController": false}, {"data": ["POST /api/checkout", 698, 1, 0.14326647564469913, 60.891117478510026, 3, 36985, 8.0, 10.0, 12.0, 22.00999999999999, 2.378502157008403, 0.7372088155791892, 1.0204652508246383], "isController": false}, {"data": ["03_AddToCart", 706, 0, 0.0, 2.0651558073654384, 0, 31, 2.0, 3.0, 4.0, 6.0, 2.3832913050376567, 0.684265277032296, 1.0021279989467609], "isController": true}, {"data": ["POST /api/cart", 706, 0, 0.0, 2.0651558073654384, 0, 31, 2.0, 3.0, 4.0, 6.0, 2.3832993505002906, 0.6842675869600443, 1.0021313819085298], "isController": false}, {"data": ["GET /api/orders/my-orders", 694, 0, 0.0, 2.716138328530257, 1, 22, 2.0, 4.0, 5.0, 9.0, 2.3798501448828078, 1.4220677573598752, 0.8212448080088472], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 1, 100.0, 0.028224668360146768], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 3543, 1, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["POST /api/checkout", 698, 1, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
